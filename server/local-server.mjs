/**
 * Local Node 24 server using built-in node:sqlite + SSE live updates + static dist/ serving.
 * Shares the exact same API/Auth/SQL logic with Cloudflare Pages Functions (functions/_lib/backend.js).
 */
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { DatabaseSync } from 'node:sqlite';
import {
  handleApiRequest,
  ensureSchemaAndAdmin,
  authenticateRequest,
  getDashboardSnapshot,
} from '../functions/_lib/backend.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, '..');

function loadEnvFile(filePath) {
  const vars = { ...process.env };
  if (!fs.existsSync(filePath)) return vars;
  const content = fs.readFileSync(filePath, 'utf8');
  for (const rawLine of content.split(/\r?\n/)) {
    const line = rawLine.trim();
    if (!line || line.startsWith('#')) continue;
    const eq = line.indexOf('=');
    if (eq === -1) continue;
    const key = line.slice(0, eq).trim();
    let val = line.slice(eq + 1).trim();
    if ((val.startsWith('"') && val.endsWith('"')) || (val.startsWith("'") && val.endsWith("'"))) {
      val = val.slice(1, -1);
    }
    if (!vars[key]) vars[key] = val;
  }
  return vars;
}

export function createSqliteAdapter(sqliteDb) {
  return {
    async all(sql, params = []) {
      return sqliteDb.prepare(sql).all(...params);
    },
    async first(sql, params = []) {
      return sqliteDb.prepare(sql).get(...params) ?? null;
    },
    async run(sql, params = []) {
      const info = sqliteDb.prepare(sql).run(...params);
      return {
        lastInsertRowid: info?.lastInsertRowid ? Number(info.lastInsertRowid) : null,
        changes: info?.changes ?? 0,
      };
    },
  };
}

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.mjs': 'application/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.png': 'image/png',
  '.webp': 'image/webp',
  '.mp3': 'audio/mpeg',
  '.mp4': 'video/mp4',
  '.webm': 'video/webm',
  '.wav': 'audio/wav',
  '.ico': 'image/x-icon',
  '.woff2': 'font/woff2',
};

export function createLocalServer({
  dbPath = path.join(rootDir, 'data', 'invitatie.sqlite'),
  env = loadEnvFile(path.join(rootDir, '.env')),
  distDir = path.join(rootDir, 'dist'),
} = {}) {
  fs.mkdirSync(path.dirname(dbPath), { recursive: true });
  const sqlite = new DatabaseSync(dbPath);
  sqlite.exec('PRAGMA journal_mode = WAL;');
  sqlite.exec('PRAGMA busy_timeout = 5000;');
  const db = createSqliteAdapter(sqlite);

  const sseClients = new Set();

  async function broadcastSnapshot(eventInfo) {
    if (sseClients.size === 0) return;
    try {
      const snapshot = await getDashboardSnapshot(db);
      const payload = `event: dashboard_update\ndata: ${JSON.stringify({
        event: eventInfo,
        snapshot,
      })}\n\n`;
      for (const res of sseClients) {
        try {
          res.write(payload);
        } catch {
          sseClients.delete(res);
        }
      }
    } catch (err) {
      console.error('SSE broadcast error:', err);
    }
  }

  const server = http.createServer(async (req, res) => {
    try {
      const host = req.headers.host || '127.0.0.1:3000';
      const fullUrl = new URL(req.url || '/', `http://${host}`);

      // Build Web Fetch Request from Node IncomingMessage
      const headers = new Headers();
      for (const [key, value] of Object.entries(req.headers)) {
        if (Array.isArray(value)) {
          for (const v of value) headers.append(key, v);
        } else if (value !== undefined) {
          headers.set(key, value);
        }
      }
      if (!headers.has('x-forwarded-for') && req.socket?.remoteAddress) {
        headers.set('x-forwarded-for', req.socket.remoteAddress);
      }

      // Dedicated SSE endpoint for instant real-time local Dashboard updates
      if (fullUrl.pathname === '/api/admin/stream' && req.method === 'GET') {
        await ensureSchemaAndAdmin(db, env);
        const webReq = new Request(fullUrl.toString(), { method: 'GET', headers });
        const user = await authenticateRequest(webReq, env);
        if (!user) {
          res.writeHead(401, { 'Content-Type': 'application/json; charset=utf-8' });
          res.end(JSON.stringify({ error: 'Acces neautorizat.' }));
          return;
        }

        res.writeHead(200, {
          'Content-Type': 'text/event-stream; charset=utf-8',
          'Cache-Control': 'no-cache, no-transform',
          Connection: 'keep-alive',
        });
        res.write('retry: 3000\n\n');
        sseClients.add(res);

        const heartbeat = setInterval(() => {
          try {
            res.write(': ping\n\n');
          } catch {
            clearInterval(heartbeat);
            sseClients.delete(res);
          }
        }, 20000);

        req.on('close', () => {
          clearInterval(heartbeat);
          sseClients.delete(res);
        });
        return;
      }

      if (fullUrl.pathname.startsWith('/api/')) {
        const chunks = [];
        for await (const chunk of req) chunks.push(chunk);
        const bodyBuf = Buffer.concat(chunks);

        const webReq = new Request(fullUrl.toString(), {
          method: req.method,
          headers,
          body: req.method !== 'GET' && req.method !== 'HEAD' && bodyBuf.length ? bodyBuf : undefined,
        });

        const webRes = await handleApiRequest({
          request: webReq,
          db,
          env,
          supportsSse: true,
          onDataChange: (info) => {
            void broadcastSnapshot(info);
          },
        });

        const resHeaders = {};
        webRes.headers.forEach((value, key) => {
          resHeaders[key] = value;
        });
        res.writeHead(webRes.status, resHeaders);
        const ab = await webRes.arrayBuffer();
        res.end(Buffer.from(ab));
        return;
      }

      // Serve built static assets from dist/
      const safeRelPath = decodeURIComponent(fullUrl.pathname).replace(/^\/+/, '');
      let filePath = path.resolve(distDir, safeRelPath || 'index.html');
      if (!filePath.startsWith(path.resolve(distDir))) {
        res.writeHead(403);
        res.end('Forbidden');
        return;
      }

      if (!fs.existsSync(filePath) || fs.statSync(filePath).isDirectory()) {
        // SPA fallback to index.html
        filePath = path.join(distDir, 'index.html');
      }

      if (!fs.existsSync(filePath)) {
        res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
        res.end('Build missing. Run: npm run build');
        return;
      }

      const ext = path.extname(filePath).toLowerCase();
      const mime = MIME_TYPES[ext] || 'application/octet-stream';
      const stat = fs.statSync(filePath);

      // Support HTTP Range requests for audio/video seeking on iOS Safari & Chrome!
      const range = req.headers.range;
      if (range && (ext === '.mp3' || ext === '.mp4' || ext === '.webm')) {
        const match = range.match(/bytes=(\d+)-(\d*)/);
        if (match) {
          const start = parseInt(match[1], 10);
          const end = match[2] ? Math.min(parseInt(match[2], 10), stat.size - 1) : stat.size - 1;
          if (start < stat.size && end >= start) {
            res.writeHead(206, {
              'Content-Range': `bytes ${start}-${end}/${stat.size}`,
              'Accept-Ranges': 'bytes',
              'Content-Length': end - start + 1,
              'Content-Type': mime,
            });
            fs.createReadStream(filePath, { start, end }).pipe(res);
            return;
          }
        }
      }

      res.writeHead(200, {
        'Content-Type': mime,
        'Content-Length': stat.size,
        'Accept-Ranges': 'bytes',
        'Cache-Control': safeRelPath.startsWith('assets/') ? 'public, max-age=31536000, immutable' : 'no-cache',
      });
      fs.createReadStream(filePath).pipe(res);
    } catch (err) {
      console.error('Server error:', err);
      if (!res.headersSent) {
        res.writeHead(500, { 'Content-Type': 'application/json; charset=utf-8' });
      }
      res.end(JSON.stringify({ error: 'Eroare internă server.' }));
    }
  });

  return { server, sqlite, db, env };
}

// Run standalone only when executed directly
const isMain = process.argv[1] && path.resolve(process.argv[1]) === path.resolve(fileURLToPath(import.meta.url));
if (isMain) {
  const env = loadEnvFile(path.join(rootDir, '.env'));
  const port = Number(env.PORT || 3000);
  const { server } = createLocalServer({ env });
  server.listen(port, '0.0.0.0', () => {
    console.log(`\n✨ Invitatie Digitala Andreea & Andrei ruleaza pe: http://localhost:${port}`);
    console.log(`📱 Pentru test pe telefon (aceeasi retea Wi-Fi), foloseste IP-ul PC-ului pe portul ${port}.\n`);
  });
}
