/**
 * Shared backend core for:
 * - Node 24 local server (node:sqlite)
 * - Netlify Functions v2 (Netlify Blobs zero-config OR Neon/Supabase Postgres)
 * - Cloudflare Pages Functions (Cloudflare D1)
 * Uses Web Crypto API exclusively for 100% cross-runtime compatibility.
 */

const SESSION_COOKIE_NAME = 'aa_admin_session';
const PBKDF2_ITERATIONS = 100000;
const SESSION_TTL_SECONDS = 60 * 60 * 24 * 7; // 7 days

const loginAttempts = new Map();
const initializedDbs = new WeakSet();

function getTextEncoder() {
  return new TextEncoder();
}

function bytesToHex(bytes) {
  return Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
}

function hexToBytes(hex) {
  const bytes = new Uint8Array(hex.length / 2);
  for (let i = 0; i < bytes.length; i++) {
    bytes[i] = parseInt(hex.slice(i * 2, i * 2 + 2), 16);
  }
  return bytes;
}

function base64UrlEncode(input) {
  const bytes = typeof input === 'string' ? getTextEncoder().encode(input) : input;
  let binary = '';
  for (let i = 0; i < bytes.length; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function base64UrlDecodeToBytes(str) {
  const padded = str.replace(/-/g, '+').replace(/_/g, '/') + '==='.slice((str.length + 3) % 4);
  const binary = atob(padded);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

function constantTimeEqual(a, b) {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) {
    diff |= a[i] ^ b[i];
  }
  return diff === 0;
}

async function sha256Hex(value) {
  const digest = await crypto.subtle.digest('SHA-256', getTextEncoder().encode(String(value)));
  return bytesToHex(new Uint8Array(digest));
}

function getClientIp(request) {
  const candidates = [
    request.headers.get('cf-connecting-ip'),
    request.headers.get('x-nf-client-connection-ip'),
    request.headers.get('x-real-ip'),
    request.headers.get('x-forwarded-for')?.split(',')[0],
  ];
  for (const raw of candidates) {
    const cleaned = sanitizeText(raw || '', 64);
    if (cleaned) {
      return cleaned.startsWith('::ffff:') ? cleaned.slice(7) : cleaned;
    }
  }
  return '';
}

export async function hashPassword(password) {
  const salt = crypto.getRandomValues(new Uint8Array(16));
  const keyMaterial = await crypto.subtle.importKey(
    'raw',
    getTextEncoder().encode(password),
    'PBKDF2',
    false,
    ['deriveBits']
  );
  const bits = await crypto.subtle.deriveBits(
    {
      name: 'PBKDF2',
      salt,
      iterations: PBKDF2_ITERATIONS,
      hash: 'SHA-256',
    },
    keyMaterial,
    256
  );
  return `pbkdf2_sha256$${PBKDF2_ITERATIONS}$${bytesToHex(salt)}$${bytesToHex(new Uint8Array(bits))}`;
}

export async function verifyPassword(password, storedHash) {
  if (!storedHash || typeof storedHash !== 'string') return false;
  const parts = storedHash.split('$');
  if (parts.length !== 4 || parts[0] !== 'pbkdf2_sha256') return false;

  const iterations = Number(parts[1]);
  if (!Number.isFinite(iterations) || iterations < 10000 || iterations > 100000) return false;

  const salt = hexToBytes(parts[2]);
  const expected = hexToBytes(parts[3]);
  const keyMaterial = await crypto.subtle.importKey(
    'raw',
    getTextEncoder().encode(password),
    'PBKDF2',
    false,
    ['deriveBits']
  );
  const bits = await crypto.subtle.deriveBits(
    {
      name: 'PBKDF2',
      salt,
      iterations,
      hash: 'SHA-256',
    },
    keyMaterial,
    256
  );
  return constantTimeEqual(new Uint8Array(bits), expected);
}

async function importHmacKey(secret) {
  return crypto.subtle.importKey(
    'raw',
    getTextEncoder().encode(secret),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign', 'verify']
  );
}

async function signJwt(payload, secret) {
  const header = base64UrlEncode(JSON.stringify({ alg: 'HS256', typ: 'JWT' }));
  const body = base64UrlEncode(JSON.stringify(payload));
  const signingInput = `${header}.${body}`;
  const key = await importHmacKey(secret);
  const sig = await crypto.subtle.sign('HMAC', key, getTextEncoder().encode(signingInput));
  return `${signingInput}.${base64UrlEncode(new Uint8Array(sig))}`;
}

async function verifyJwt(token, secret) {
  if (!token || typeof token !== 'string') return null;
  const parts = token.split('.');
  if (parts.length !== 3) return null;
  const [header, body, sig] = parts;
  const signingInput = `${header}.${body}`;
  const key = await importHmacKey(secret);
  const valid = await crypto.subtle.verify(
    'HMAC',
    key,
    base64UrlDecodeToBytes(sig),
    getTextEncoder().encode(signingInput)
  );
  if (!valid) return null;
  try {
    const payload = JSON.parse(new TextDecoder().decode(base64UrlDecodeToBytes(body)));
    if (typeof payload.exp !== 'number' || Date.now() / 1000 > payload.exp) {
      return null;
    }
    return payload;
  } catch {
    return null;
  }
}

function parseCookies(cookieHeader) {
  const result = {};
  if (!cookieHeader) return result;
  for (const part of cookieHeader.split(';')) {
    const eq = part.indexOf('=');
    if (eq === -1) continue;
    const key = part.slice(0, eq).trim();
    const val = part.slice(eq + 1).trim();
    if (key) result[key] = decodeURIComponent(val);
  }
  return result;
}

function getJwtSecret(env) {
  return env?.JWT_SECRET || 'fallback-dev-only-change-in-cloudflare-secrets-2027';
}

function jsonResponse(data, status = 200, extraHeaders = {}) {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': 'no-store',
      ...extraHeaders,
    },
  });
}

function makeSessionCookie(token, isHttps, maxAge = SESSION_TTL_SECONDS) {
  const parts = [
    `${SESSION_COOKIE_NAME}=${encodeURIComponent(token)}`,
    'Path=/',
    'HttpOnly',
    'SameSite=Lax',
    `Max-Age=${maxAge}`,
  ];
  if (isHttps) parts.push('Secure');
  return parts.join('; ');
}

export async function ensureSchemaAndAdmin(db, env) {
  if (db?.isStorageAdapter) {
    return db.init(env);
  }
  if (initializedDbs.has(db)) return;

  const isPg = db?.dialect === 'postgres';
  const autoId = isPg ? 'SERIAL PRIMARY KEY' : 'INTEGER PRIMARY KEY AUTOINCREMENT';

  const ddlStatements = [
    `CREATE TABLE IF NOT EXISTS visitors (
      visitor_id TEXT PRIMARY KEY,
      first_seen_at TEXT NOT NULL,
      last_seen_at TEXT NOT NULL,
      visit_count INTEGER NOT NULL DEFAULT 1,
      user_agent TEXT
    )`,
    `CREATE TABLE IF NOT EXISTS visit_logs (
      id ${autoId},
      visitor_id TEXT NOT NULL,
      visited_at TEXT NOT NULL,
      path TEXT NOT NULL DEFAULT '/'
    )`,
    `CREATE INDEX IF NOT EXISTS idx_visit_logs_visited_at ON visit_logs(visited_at)`,
    `CREATE INDEX IF NOT EXISTS idx_visit_logs_visitor_id ON visit_logs(visitor_id)`,
    `CREATE TABLE IF NOT EXISTS rsvps (
      id ${autoId},
      status TEXT NOT NULL CHECK(status IN ('accepted', 'declined')),
      full_name TEXT NOT NULL,
      has_companion INTEGER NOT NULL DEFAULT 0,
      companion_name TEXT,
      has_children INTEGER NOT NULL DEFAULT 0,
      children_count INTEGER NOT NULL DEFAULT 0,
      children_ages_json TEXT NOT NULL DEFAULT '[]',
      wants_child_menu INTEGER NOT NULL DEFAULT 0,
      wants_vegan_menu INTEGER NOT NULL DEFAULT 0,
      companion_wants_vegan_menu INTEGER NOT NULL DEFAULT 0,
      child_wants_vegan_menu INTEGER NOT NULL DEFAULT 0,
      has_allergies INTEGER NOT NULL DEFAULT 0,
      allergies_text TEXT,
      additional_notes TEXT,
      client_ip TEXT,
      visitor_id TEXT,
      created_at TEXT NOT NULL
    )`,
    `CREATE INDEX IF NOT EXISTS idx_rsvps_status ON rsvps(status)`,
    `CREATE INDEX IF NOT EXISTS idx_rsvps_created_at ON rsvps(created_at DESC)`,
    `CREATE TABLE IF NOT EXISTS admin_users (
      id ${autoId},
      username TEXT UNIQUE NOT NULL,
      password_hash TEXT NOT NULL,
      display_name TEXT NOT NULL,
      created_at TEXT NOT NULL
    )`,
  ];

  for (const sql of ddlStatements) {
    await db.run(sql);
  }

  // Safely migrate pre-existing rsvps tables without touching or losing saved rows
  const extraRsvpColumns = [
    ['wants_vegan_menu', 'INTEGER NOT NULL DEFAULT 0'],
    ['companion_wants_vegan_menu', 'INTEGER NOT NULL DEFAULT 0'],
    ['child_wants_vegan_menu', 'INTEGER NOT NULL DEFAULT 0'],
    ['has_allergies', 'INTEGER NOT NULL DEFAULT 0'],
    ['allergies_text', 'TEXT'],
    ['additional_notes', 'TEXT'],
    ['client_ip', 'TEXT'],
  ];

  let existingColumns = new Set();
  if (isPg) {
    const colRows = await db.all(
      "SELECT column_name FROM information_schema.columns WHERE table_name = 'rsvps'"
    );
    existingColumns = new Set(colRows.map((c) => c.column_name));
  } else {
    const colRows = await db.all('PRAGMA table_info(rsvps)');
    existingColumns = new Set(colRows.map((c) => c.name));
  }

  for (const [colName, colDef] of extraRsvpColumns) {
    if (!existingColumns.has(colName)) {
      await db.run(`ALTER TABLE rsvps ADD COLUMN ${colName} ${colDef}`);
    }
  }

  await db.run('CREATE INDEX IF NOT EXISTS idx_rsvps_client_ip ON rsvps(client_ip)');
  await db.run('CREATE INDEX IF NOT EXISTS idx_rsvps_visitor_id ON rsvps(visitor_id)');

  const countRow = await db.first('SELECT COUNT(*) AS cnt FROM admin_users');
  const username = (env?.ADMIN_USERNAME || 'sisilicafam').trim().toLowerCase();
  const initialPassword = env?.ADMIN_PASSWORD || '212121';
  const passwordHash = env?.ADMIN_PASSWORD_HASH || (await hashPassword(initialPassword));

  if (!countRow || Number(countRow.cnt) === 0) {
    await db.run(
      'INSERT INTO admin_users (username, password_hash, display_name, created_at) VALUES (?, ?, ?, ?)',
      [username, passwordHash, 'Andreea & Andrei', new Date().toISOString()]
    );
  } else if (username !== 'andreea.andrei') {
    const desiredExists = await db.first('SELECT id FROM admin_users WHERE username = ?', [username]);
    const legacyRow = await db.first('SELECT id FROM admin_users WHERE username = ?', ['andreea.andrei']);
    if (!desiredExists && legacyRow) {
      await db.run('UPDATE admin_users SET username = ?, password_hash = ? WHERE id = ?', [
        username,
        passwordHash,
        legacyRow.id,
      ]);
    }
  }

  initializedDbs.add(db);
}

async function authenticateRequest(request, env) {
  const cookies = parseCookies(request.headers.get('Cookie'));
  let token = cookies[SESSION_COOKIE_NAME];
  if (!token) {
    const authHeader = request.headers.get('Authorization');
    if (authHeader && authHeader.startsWith('Bearer ')) {
      token = authHeader.slice(7).trim();
    }
  }
  if (!token) return null;
  const payload = await verifyJwt(token, getJwtSecret(env));
  if (!payload || !payload.username) return null;
  return {
    id: payload.sub,
    username: payload.username,
    displayName: payload.displayName || 'Andreea & Andrei',
  };
}

function checkRateLimit(clientIp) {
  const now = Date.now();
  const windowMs = 10 * 60 * 1000;
  const entry = loginAttempts.get(clientIp);
  if (!entry || now - entry.windowStart > windowMs) {
    return true;
  }
  return entry.count < 10;
}

function recordFailedLogin(clientIp) {
  const now = Date.now();
  const windowMs = 10 * 60 * 1000;
  const entry = loginAttempts.get(clientIp);
  if (!entry || now - entry.windowStart > windowMs) {
    loginAttempts.set(clientIp, { count: 1, windowStart: now });
  } else {
    entry.count += 1;
  }
}

function clearFailedLogin(clientIp) {
  loginAttempts.delete(clientIp);
}

function sanitizeText(val, maxLen = 120) {
  if (typeof val !== 'string') return '';
  return val.replace(/\s+/g, ' ').trim().slice(0, maxLen);
}

function safeParseJsonArray(raw) {
  try {
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function formatDateRo(iso) {
  try {
    return new Intl.DateTimeFormat('ro-RO', {
      timeZone: 'Europe/Bucharest',
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
    }).format(new Date(iso));
  } catch {
    return iso;
  }
}

function csvEscape(val) {
  const s = String(val ?? '');
  if (/[;"\n\r,]/.test(s)) {
    return `"${s.replace(/"/g, '""')}"`;
  }
  return s;
}

export async function getDashboardSnapshot(db) {
  if (db?.isStorageAdapter) {
    return db.getDashboardData();
  }
  const uniqueRow = await db.first('SELECT COUNT(*) AS cnt FROM visitors');
  const hitsRow = await db.first('SELECT COUNT(*) AS cnt FROM visit_logs');
  const rsvpRows = await db.all(
    `SELECT id, status, full_name, has_companion, companion_name, has_children,
            children_count, children_ages_json, wants_child_menu,
            wants_vegan_menu, companion_wants_vegan_menu, child_wants_vegan_menu,
            has_allergies, allergies_text, additional_notes, created_at
     FROM rsvps
     ORDER BY created_at DESC, id DESC`
  );

  const normalized = rsvpRows.map((row) => ({
    id: row.id,
    status: row.status,
    fullName: row.full_name,
    hasCompanion: Boolean(row.has_companion),
    companionName: row.companion_name || null,
    hasChildren: Boolean(row.has_children),
    childrenCount: Number(row.children_count) || 0,
    childrenAges: safeParseJsonArray(row.children_ages_json),
    wantsChildMenu: Boolean(row.wants_child_menu),
    wantsVeganMenu: Boolean(row.wants_vegan_menu),
    companionWantsVeganMenu: Boolean(row.companion_wants_vegan_menu),
    childWantsVeganMenu: Boolean(row.child_wants_vegan_menu),
    hasAllergies: Boolean(row.has_allergies),
    allergiesText: row.allergies_text || null,
    additionalNotes: row.additional_notes || null,
    createdAt: row.created_at,
  }));

  return buildSnapshotFromItems(
    Number(uniqueRow?.cnt || 0),
    Number(hitsRow?.cnt || 0),
    normalized
  );
}

function buildSnapshotFromItems(uniqueVisitors, totalVisits, rsvpItems) {
  const acceptedList = [];
  const declinedList = [];
  let acceptedAdults = 0;
  let companionsCount = 0;
  let totalChildren = 0;
  let childMenuRequests = 0;
  let veganMenusCount = 0;
  let adultVeganMenusCount = 0;
  let childVeganMenusCount = 0;
  let allergiesCount = 0;

  const sorted = [...rsvpItems].sort((a, b) =>
    String(b.createdAt || '').localeCompare(String(a.createdAt || ''))
  );

  for (const raw of sorted) {
    const hasCompanion = Boolean(raw.hasCompanion);
    const wantsChildMenu = Boolean(raw.wantsChildMenu);
    const wantsVeganMenu = Boolean(raw.wantsVeganMenu);
    const companionWantsVeganMenu = hasCompanion && Boolean(raw.companionWantsVeganMenu);
    const childWantsVeganMenu = wantsChildMenu && Boolean(raw.childWantsVeganMenu);
    const hasAllergies = Boolean(raw.hasAllergies);

    const item = {
      id: raw.id,
      status: raw.status,
      fullName: raw.fullName,
      hasCompanion,
      companionName: raw.companionName || null,
      hasChildren: Boolean(raw.hasChildren),
      childrenCount: Number(raw.childrenCount) || 0,
      childrenAges: Array.isArray(raw.childrenAges) ? raw.childrenAges : [],
      wantsChildMenu,
      wantsVeganMenu,
      companionWantsVeganMenu,
      childWantsVeganMenu,
      hasAllergies,
      allergiesText: raw.allergiesText || null,
      additionalNotes: raw.additionalNotes || null,
      createdAt: raw.createdAt,
    };

    if (item.status === 'accepted') {
      acceptedList.push(item);
      acceptedAdults += 1 + (item.hasCompanion ? 1 : 0);
      if (item.hasCompanion) companionsCount += 1;
      totalChildren += item.childrenCount;
      if (item.wantsChildMenu) childMenuRequests += 1;
      if (item.wantsVeganMenu) {
        veganMenusCount += 1;
        adultVeganMenusCount += 1;
      }
      if (item.companionWantsVeganMenu) {
        veganMenusCount += 1;
        adultVeganMenusCount += 1;
      }
      if (item.childWantsVeganMenu) {
        veganMenusCount += 1;
        childVeganMenusCount += 1;
      }
      if (item.hasAllergies) allergiesCount += 1;
    } else {
      declinedList.push({
        id: item.id,
        status: 'declined',
        fullName: item.fullName,
        additionalNotes: item.additionalNotes || null,
        createdAt: item.createdAt,
      });
    }
  }

  return {
    stats: {
      uniqueVisitors: Number(uniqueVisitors || 0),
      totalVisits: Number(totalVisits || 0),
      acceptedResponses: acceptedList.length,
      declinedResponses: declinedList.length,
      acceptedAdults,
      companionsCount,
      totalChildren,
      childMenuRequests,
      veganMenusCount,
      normalAdultMenusCount: Math.max(0, acceptedAdults - adultVeganMenusCount),
      normalChildMenusCount: Math.max(0, childMenuRequests - childVeganMenusCount),
      allergiesCount,
      totalAttendingPeople: acceptedAdults + totalChildren,
    },
    acceptedList,
    declinedList,
    serverTime: new Date().toISOString(),
  };
}

async function listAllBlobKeys(blobStore, prefix) {
  const keys = [];
  for await (const page of blobStore.list({ prefix, paginate: true })) {
    for (const b of page?.blobs || []) {
      keys.push(b.key);
    }
  }
  return keys;
}

async function readBlobsBatched(blobStore, keys, batchSize = 25) {
  const results = [];
  for (let i = 0; i < keys.length; i += batchSize) {
    const chunk = keys.slice(i, i + batchSize);
    const docs = await Promise.all(
      chunk.map((key) => blobStore.get(key, { type: 'json' }).catch(() => null))
    );
    for (const d of docs) {
      if (d) results.push(d);
    }
  }
  return results;
}

export function createNetlifyBlobsStorage(blobStore) {
  return {
    isStorageAdapter: true,
    async init(env) {
      const existingAdmins = await listAllBlobKeys(blobStore, 'admin_users/');
      const username = (env?.ADMIN_USERNAME || 'sisilicafam').trim().toLowerCase();
      const initialPassword = env?.ADMIN_PASSWORD || '212121';
      const passwordHash = env?.ADMIN_PASSWORD_HASH || (await hashPassword(initialPassword));

      if (existingAdmins.length === 0) {
        await blobStore.setJSON(
          `admin_users/${username}`,
          {
            id: username,
            username,
            password_hash: passwordHash,
            display_name: 'Andreea & Andrei',
            created_at: new Date().toISOString(),
          },
          { onlyIfNew: true }
        );
        return;
      }

      if (
        username !== 'andreea.andrei' &&
        !existingAdmins.includes(`admin_users/${username}`) &&
        existingAdmins.includes('admin_users/andreea.andrei')
      ) {
        await blobStore.setJSON(
          `admin_users/${username}`,
          {
            id: username,
            username,
            password_hash: passwordHash,
            display_name: 'Andreea & Andrei',
            created_at: new Date().toISOString(),
          },
          { onlyIfNew: true }
        );
        await blobStore.delete('admin_users/andreea.andrei');
      }
    },
    async recordVisit({ visitorId, userAgent, now }) {
      const key = `visitors/${visitorId}`;
      const existing = await blobStore.get(key, { type: 'json' }).catch(() => null);
      await blobStore.setJSON(key, {
        visitor_id: visitorId,
        first_seen_at: existing?.first_seen_at || now,
        last_seen_at: now,
        visit_count: Number(existing?.visit_count || 0) + 1,
        user_agent: userAgent || existing?.user_agent || '',
      });
    },
    async checkExistingSubmission({ clientIp, visitorId }) {
      if (clientIp) {
        const ipHash = await sha256Hex(clientIp);
        const ipLock = await blobStore.get(`rsvp_ip_locks/${ipHash}`, { type: 'json' }).catch(() => null);
        if (ipLock?.rsvpId) {
          return { alreadySubmitted: true, ownStatus: ipLock.status || 'accepted' };
        }
      }
      if (visitorId) {
        const vidLock = await blobStore.get(`rsvp_vid_locks/${visitorId}`, { type: 'json' }).catch(() => null);
        if (vidLock?.rsvpId) {
          return { alreadySubmitted: true, ownStatus: vidLock.status || 'accepted' };
        }
      }
      return { alreadySubmitted: false };
    },
    async insertRsvp({
      status,
      fullName,
      hasCompanion,
      companionName,
      hasChildren,
      childrenCount,
      childrenAges,
      wantsChildMenu,
      wantsVeganMenu,
      companionWantsVeganMenu,
      childWantsVeganMenu,
      hasAllergies,
      allergiesText,
      additionalNotes,
      clientIp,
      visitorId,
      now,
    }) {
      const suffix = crypto.randomUUID().replace(/-/g, '').slice(0, 10);
      const id = `${Date.now()}_${suffix}`;
      const ipHash = clientIp ? await sha256Hex(clientIp) : null;

      await blobStore.setJSON(`rsvps/${id}`, {
        id,
        status,
        fullName,
        hasCompanion: Boolean(hasCompanion),
        companionName: companionName || null,
        hasChildren: Boolean(hasChildren),
        childrenCount: Number(childrenCount) || 0,
        childrenAges: Array.isArray(childrenAges) ? childrenAges : [],
        wantsChildMenu: Boolean(wantsChildMenu),
        wantsVeganMenu: Boolean(wantsVeganMenu),
        companionWantsVeganMenu: Boolean(companionWantsVeganMenu),
        childWantsVeganMenu: Boolean(childWantsVeganMenu),
        hasAllergies: Boolean(hasAllergies),
        allergiesText: allergiesText || null,
        additionalNotes: additionalNotes || null,
        ipHash,
        visitorId: visitorId || null,
        createdAt: now,
      });

      if (ipHash) {
        await blobStore.setJSON(`rsvp_ip_locks/${ipHash}`, { rsvpId: id, status, createdAt: now });
      }
      if (visitorId) {
        await blobStore.setJSON(`rsvp_vid_locks/${visitorId}`, { rsvpId: id, status, createdAt: now });
      }
      return id;
    },
    async deleteRsvp(id) {
      const existing = await blobStore.get(`rsvps/${id}`, { type: 'json' }).catch(() => null);
      if (existing?.ipHash) {
        await blobStore.delete(`rsvp_ip_locks/${existing.ipHash}`).catch(() => {});
      }
      if (existing?.visitorId) {
        await blobStore.delete(`rsvp_vid_locks/${existing.visitorId}`).catch(() => {});
      }
      await blobStore.delete(`rsvps/${id}`);
    },
    async findAdminByUsername(username) {
      return blobStore.get(`admin_users/${username}`, { type: 'json' }).catch(() => null);
    },
    async updateAdminPasswordHash(id, newHash) {
      const key = `admin_users/${id}`;
      const existing = await blobStore.get(key, { type: 'json' });
      if (!existing) return;
      await blobStore.setJSON(key, { ...existing, password_hash: newHash });
    },
    async getDashboardData() {
      const [visitorKeys, rsvpKeys] = await Promise.all([
        listAllBlobKeys(blobStore, 'visitors/'),
        listAllBlobKeys(blobStore, 'rsvps/'),
      ]);
      const [visitorDocs, rsvpDocs] = await Promise.all([
        readBlobsBatched(blobStore, visitorKeys),
        readBlobsBatched(blobStore, rsvpKeys),
      ]);
      const totalVisits = visitorDocs.reduce(
        (sum, v) => sum + (Number(v.visit_count) || 1),
        0
      );
      return buildSnapshotFromItems(visitorDocs.length, totalVisits, rsvpDocs);
    },
  };
}

function wrapSqlDbAsStorage(db) {
  return {
    isStorageAdapter: true,
    init: (env) => ensureSchemaAndAdmin(db, env),
    async recordVisit({ visitorId, visitPath, userAgent, now }) {
      await db.run(
        `INSERT INTO visitors (visitor_id, first_seen_at, last_seen_at, visit_count, user_agent)
         VALUES (?, ?, ?, 1, ?)
         ON CONFLICT(visitor_id) DO UPDATE SET
           last_seen_at = excluded.last_seen_at,
           visit_count = visitors.visit_count + 1,
           user_agent = COALESCE(NULLIF(excluded.user_agent, ''), visitors.user_agent)`,
        [visitorId, now, now, userAgent]
      );
      await db.run(
        'INSERT INTO visit_logs (visitor_id, visited_at, path) VALUES (?, ?, ?)',
        [visitorId, now, visitPath]
      );
    },
    async checkExistingSubmission({ clientIp, visitorId }) {
      if (clientIp && visitorId) {
        const row = await db.first(
          'SELECT status FROM rsvps WHERE client_ip = ? OR visitor_id = ? LIMIT 1',
          [clientIp, visitorId]
        );
        return row ? { alreadySubmitted: true, ownStatus: row.status } : { alreadySubmitted: false };
      }
      if (clientIp) {
        const row = await db.first('SELECT status FROM rsvps WHERE client_ip = ? LIMIT 1', [
          clientIp,
        ]);
        return row ? { alreadySubmitted: true, ownStatus: row.status } : { alreadySubmitted: false };
      }
      if (visitorId) {
        const row = await db.first('SELECT status FROM rsvps WHERE visitor_id = ? LIMIT 1', [
          visitorId,
        ]);
        return row ? { alreadySubmitted: true, ownStatus: row.status } : { alreadySubmitted: false };
      }
      return { alreadySubmitted: false };
    },
    async insertRsvp({
      status,
      fullName,
      hasCompanion,
      companionName,
      hasChildren,
      childrenCount,
      childrenAges,
      wantsChildMenu,
      wantsVeganMenu,
      companionWantsVeganMenu,
      childWantsVeganMenu,
      hasAllergies,
      allergiesText,
      additionalNotes,
      clientIp,
      visitorId,
      now,
    }) {
      const isPg = db?.dialect === 'postgres';
      const sql = `INSERT INTO rsvps (
        status, full_name, has_companion, companion_name,
        has_children, children_count, children_ages_json,
        wants_child_menu, wants_vegan_menu, companion_wants_vegan_menu, child_wants_vegan_menu,
        has_allergies, allergies_text, additional_notes,
        client_ip, visitor_id, created_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)${isPg ? ' RETURNING id' : ''}`;
      const res = await db.run(sql, [
        status,
        fullName,
        hasCompanion,
        companionName,
        hasChildren,
        childrenCount,
        JSON.stringify(childrenAges),
        wantsChildMenu,
        wantsVeganMenu,
        companionWantsVeganMenu,
        childWantsVeganMenu,
        hasAllergies,
        allergiesText,
        additionalNotes,
        clientIp || null,
        visitorId,
        now,
      ]);
      return res?.lastInsertRowid ?? null;
    },
    async deleteRsvp(rawId) {
      const id = Number(rawId);
      if (!Number.isFinite(id)) return;
      await db.run('DELETE FROM rsvps WHERE id = ?', [id]);
    },
    async findAdminByUsername(username) {
      return db.first(
        'SELECT id, username, password_hash, display_name FROM admin_users WHERE username = ?',
        [username]
      );
    },
    async updateAdminPasswordHash(id, newHash) {
      await db.run('UPDATE admin_users SET password_hash = ? WHERE id = ?', [newHash, id]);
    },
    getDashboardData: () => getDashboardSnapshot(db),
  };
}

export async function handleApiRequest({
  request,
  db,
  storage,
  env,
  onDataChange,
  supportsSse = false,
}) {
  const url = new URL(request.url);
  const rawPath = url.pathname;
  const path = rawPath.startsWith('/.netlify/functions/api')
    ? '/api' + rawPath.slice('/.netlify/functions/api'.length)
    : rawPath;
  const method = request.method.toUpperCase();
  const isHttps = url.protocol === 'https:' || request.headers.get('x-forwarded-proto') === 'https';

  const store = storage || wrapSqlDbAsStorage(db);
  await store.init(env);

  // Health check
  if (path === '/api/health' && method === 'GET') {
    return jsonResponse({ ok: true, db: 'ready', timestamp: new Date().toISOString() });
  }

  // Record a visit (public, never leaks visitor counts)
  if (path === '/api/visit' && method === 'POST') {
    let body = {};
    try {
      body = await request.json();
    } catch {
      body = {};
    }

    const rawVisitorId = sanitizeText(body.visitorId || '', 80);
    const visitorId = /^[a-zA-Z0-9_-]{8,80}$/.test(rawVisitorId)
      ? rawVisitorId
      : crypto.randomUUID();
    const visitPath = sanitizeText(body.path || '/', 100) || '/';
    const userAgent = sanitizeText(request.headers.get('user-agent') || '', 240);
    const now = new Date().toISOString();

    await store.recordVisit({ visitorId, visitPath, userAgent, now });

    if (onDataChange) onDataChange({ type: 'visit', at: now });
    return jsonResponse({ ok: true, visitorId });
  }

  // Check if this phone/IP already submitted an RSVP (returns only caller's own boolean status)
  if (path === '/api/rsvp/status' && method === 'GET') {
    const rawVisitorId = sanitizeText(url.searchParams.get('visitorId') || '', 80);
    const visitorId = /^[a-zA-Z0-9_-]{8,80}$/.test(rawVisitorId) ? rawVisitorId : null;
    const clientIp = getClientIp(request) || null;
    const lock = await store.checkExistingSubmission({ clientIp, visitorId });
    return jsonResponse(lock);
  }

  // Submit RSVP (public write-only, never leaks other guests' data)
  if (path === '/api/rsvp' && method === 'POST') {
    let body;
    try {
      body = await request.json();
    } catch {
      return jsonResponse({ error: 'Date invalide.' }, 400);
    }

    const rawVisitorId = sanitizeText(body?.visitorId || '', 80);
    const visitorId = /^[a-zA-Z0-9_-]{8,80}$/.test(rawVisitorId) ? rawVisitorId : null;
    const clientIp = getClientIp(request) || null;

    const existingLock = await store.checkExistingSubmission({ clientIp, visitorId });
    if (existingLock.alreadySubmitted) {
      return jsonResponse(
        {
          error:
            'Ai trimis deja un răspuns de pe acest telefon / această rețea. Îți mulțumim!',
          alreadySubmitted: true,
          ownStatus: existingLock.ownStatus,
        },
        409
      );
    }

    const status = body?.status;
    if (status !== 'accepted' && status !== 'declined') {
      return jsonResponse({ error: 'Selectează dacă accepți sau refuzi invitația.' }, 400);
    }

    const fullName = sanitizeText(body?.fullName, 120);
    if (fullName.length < 2) {
      return jsonResponse({ error: 'Te rugăm să introduci numele și prenumele.' }, 400);
    }

    let hasCompanion = 0;
    let companionName = null;
    let hasChildren = 0;
    let childrenCount = 0;
    let childrenAges = [];
    let wantsChildMenu = 0;
    let wantsVeganMenu = 0;
    let companionWantsVeganMenu = 0;
    let childWantsVeganMenu = 0;
    let hasAllergies = 0;
    let allergiesText = null;
    const additionalNotes = sanitizeText(body?.additionalNotes, 600) || null;

    if (status === 'accepted') {
      wantsVeganMenu = body?.wantsVeganMenu ? 1 : 0;
      hasCompanion = body?.hasCompanion ? 1 : 0;
      if (hasCompanion) {
        companionName = sanitizeText(body?.companionName, 120);
        if (companionName.length < 2) {
          return jsonResponse({ error: 'Te rugăm să introduci numele persoanei însoțitoare.' }, 400);
        }
        companionWantsVeganMenu = body?.companionWantsVeganMenu ? 1 : 0;
      }

      wantsChildMenu = body?.wantsChildMenu ? 1 : 0;
      hasChildren = body?.hasChildren || wantsChildMenu ? 1 : 0;

      if (hasChildren) {
        const rawAges = Array.isArray(body?.childrenAges) ? body.childrenAges : [];
        childrenAges = rawAges
          .map((age) => sanitizeText(String(age || ''), 30))
          .filter(Boolean)
          .slice(0, 10);

        if (childrenAges.length === 0) {
          return jsonResponse({ error: 'Te rugăm să selectezi vârsta copilului.' }, 400);
        }
        childrenCount = childrenAges.length;
        childWantsVeganMenu = wantsChildMenu && body?.childWantsVeganMenu ? 1 : 0;
      }

      hasAllergies = body?.hasAllergies ? 1 : 0;
      if (hasAllergies) {
        allergiesText = sanitizeText(body?.allergiesText, 400);
        if (allergiesText.length < 2) {
          return jsonResponse(
            { error: 'Te rugăm să menționezi alergiile sau restricțiile alimentare.' },
            400
          );
        }
      }
    }

    const now = new Date().toISOString();

    const insertedId = await store.insertRsvp({
      status,
      fullName,
      hasCompanion,
      companionName,
      hasChildren,
      childrenCount,
      childrenAges,
      wantsChildMenu,
      wantsVeganMenu,
      companionWantsVeganMenu,
      childWantsVeganMenu,
      hasAllergies,
      allergiesText,
      additionalNotes,
      clientIp,
      visitorId,
      now,
    });

    if (onDataChange) onDataChange({ type: 'rsvp', status, at: now });
    return jsonResponse(
      {
        ok: true,
        id: insertedId,
        status,
        createdAt: now,
      },
      201
    );
  }

  // Auth: Login
  if (path === '/api/auth/login' && method === 'POST') {
    const clientIp =
      request.headers.get('cf-connecting-ip') ||
      request.headers.get('x-nf-client-connection-ip') ||
      request.headers.get('x-forwarded-for') ||
      'local';

    if (!checkRateLimit(clientIp)) {
      return jsonResponse(
        { error: 'Prea multe încercări eșuate. Încearcă din nou peste câteva minute.' },
        429
      );
    }

    let body;
    try {
      body = await request.json();
    } catch {
      return jsonResponse({ error: 'Date de autentificare invalide.' }, 400);
    }

    const username = sanitizeText(body?.username, 80).toLowerCase();
    const password = typeof body?.password === 'string' ? body.password : '';

    if (!username || !password) {
      return jsonResponse({ error: 'Introdu utilizatorul și parola.' }, 400);
    }

    const userRow = await store.findAdminByUsername(username);

    const isValid = userRow ? await verifyPassword(password, userRow.password_hash) : false;
    if (!isValid) {
      recordFailedLogin(clientIp);
      return jsonResponse({ error: 'Utilizator sau parolă incorectă.' }, 401);
    }

    clearFailedLogin(clientIp);
    const nowSec = Math.floor(Date.now() / 1000);
    const token = await signJwt(
      {
        sub: userRow.id,
        username: userRow.username,
        displayName: userRow.display_name,
        iat: nowSec,
        exp: nowSec + SESSION_TTL_SECONDS,
      },
      getJwtSecret(env)
    );

    return jsonResponse(
      {
        ok: true,
        user: {
          username: userRow.username,
          displayName: userRow.display_name,
        },
      },
      200,
      {
        'Set-Cookie': makeSessionCookie(token, isHttps),
      }
    );
  }

  // Auth: Logout
  if (path === '/api/auth/logout' && method === 'POST') {
    return jsonResponse(
      { ok: true },
      200,
      {
        'Set-Cookie': makeSessionCookie('', isHttps, 0),
      }
    );
  }

  // Auth: Current session
  if (path === '/api/auth/me' && method === 'GET') {
    const user = await authenticateRequest(request, env);
    if (!user) {
      return jsonResponse({ authenticated: false });
    }
    return jsonResponse({ authenticated: true, user });
  }

  // Protected Admin Routes below
  if (path.startsWith('/api/admin/')) {
    const user = await authenticateRequest(request, env);
    if (!user) {
      return jsonResponse({ error: 'Acces neautorizat. Autentificarea mirilor este necesară.' }, 401);
    }

    if (path === '/api/admin/dashboard' && method === 'GET') {
      const snapshot = await store.getDashboardData();
      return jsonResponse({ ...snapshot, supportsSse: Boolean(supportsSse) });
    }

    if (path === '/api/admin/change-password' && method === 'POST') {
      let body;
      try {
        body = await request.json();
      } catch {
        return jsonResponse({ error: 'Date invalide.' }, 400);
      }
      const currentPassword = typeof body?.currentPassword === 'string' ? body.currentPassword : '';
      const newPassword = typeof body?.newPassword === 'string' ? body.newPassword : '';
      if (newPassword.length < 8) {
        return jsonResponse({ error: 'Parola nouă trebuie să aibă cel puțin 8 caractere.' }, 400);
      }

      const userRow = await store.findAdminByUsername(user.username);
      if (!userRow || !(await verifyPassword(currentPassword, userRow.password_hash))) {
        return jsonResponse({ error: 'Parola actuală este incorectă.' }, 400);
      }

      const newHash = await hashPassword(newPassword);
      await store.updateAdminPasswordHash(userRow.id, newHash);
      return jsonResponse({ ok: true });
    }

    if (path === '/api/admin/export.csv' && method === 'GET') {
      const snapshot = await store.getDashboardData();
      const headers = [
        'Status',
        'Nume și prenume',
        'Meniu titular',
        'Vine însoțit(ă)',
        'Nume însoțitor',
        'Meniu însoțitor',
        'Număr copii',
        'Vârsta copiilor',
        'Meniu copil',
        'Alergii / restricții',
        'Urări / Detalii suplimentare',
        'Data și ora confirmării',
      ];
      const rows = [];
      for (const item of snapshot.acceptedList) {
        const childMenuLabel = !item.wantsChildMenu
          ? 'Nu'
          : item.childWantsVeganMenu
            ? 'Meniu vegan copil'
            : 'Meniu normal copil';
        rows.push([
          'Acceptat',
          item.fullName,
          item.wantsVeganMenu ? 'Meniu vegan' : 'Meniu normal',
          item.hasCompanion ? 'Da' : 'Nu',
          item.companionName || '-',
          item.hasCompanion
            ? item.companionWantsVeganMenu
              ? 'Meniu vegan'
              : 'Meniu normal'
            : '-',
          item.childrenCount,
          item.childrenAges.length ? item.childrenAges.join(', ') : '-',
          childMenuLabel,
          item.hasAllergies ? item.allergiesText || 'Da' : 'Nu',
          item.additionalNotes || '-',
          formatDateRo(item.createdAt),
        ]);
      }
      for (const item of snapshot.declinedList) {
        rows.push([
          'Refuzat',
          item.fullName,
          '-',
          '-',
          '-',
          '-',
          0,
          '-',
          '-',
          '-',
          item.additionalNotes || '-',
          formatDateRo(item.createdAt),
        ]);
      }

      const csvContent =
        '\uFEFF' +
        [headers, ...rows].map((line) => line.map(csvEscape).join(',')).join('\r\n');

      return new Response(csvContent, {
        status: 200,
        headers: {
          'Content-Type': 'text/csv; charset=utf-8',
          'Content-Disposition': 'attachment; filename="Confirmari_Andreea_si_Andrei.csv"',
          'Cache-Control': 'no-store',
        },
      });
    }

    const deleteMatch = path.match(/^\/api\/admin\/rsvp\/([a-zA-Z0-9_-]+)$/);
    if (deleteMatch && method === 'DELETE') {
      const id = deleteMatch[1];
      await store.deleteRsvp(id);
      if (onDataChange) onDataChange({ type: 'delete', id, at: new Date().toISOString() });
      return jsonResponse({ ok: true });
    }

    return jsonResponse({ error: 'Rută admin inexistentă.' }, 404);
  }

  return jsonResponse({ error: 'Rută API inexistentă.' }, 404);
}

export { authenticateRequest };
