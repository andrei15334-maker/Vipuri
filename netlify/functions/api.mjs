import { getStore } from '@netlify/blobs';
import { neon } from '@neondatabase/serverless';
import { createNetlifyBlobsStorage, handleApiRequest } from '../../functions/_lib/backend.js';

function convertPlaceholders(sqlText) {
  let idx = 0;
  return sqlText.replace(/\?/g, () => `$${++idx}`);
}

function createPostgresDbAdapter(databaseUrl) {
  const sql = neon(databaseUrl);
  return {
    dialect: 'postgres',
    async all(queryText, params = []) {
      const rows = await sql.query(convertPlaceholders(queryText), params);
      return Array.isArray(rows) ? rows : [];
    },
    async first(queryText, params = []) {
      const rows = await sql.query(convertPlaceholders(queryText), params);
      return Array.isArray(rows) && rows.length > 0 ? rows[0] : null;
    },
    async run(queryText, params = []) {
      const rows = await sql.query(convertPlaceholders(queryText), params);
      const first = Array.isArray(rows) && rows.length > 0 ? rows[0] : null;
      return {
        lastInsertRowid: first?.id ?? null,
        changes: Array.isArray(rows) ? rows.length : 1,
      };
    },
  };
}

export default async function handler(request) {
  const databaseUrl = process.env.NETLIFY_DATABASE_URL || process.env.DATABASE_URL;

  try {
    if (databaseUrl) {
      const db = createPostgresDbAdapter(databaseUrl);
      return await handleApiRequest({
        request,
        db,
        env: process.env,
      });
    }

    // Zero-config Netlify Blobs persistent storage (active automatically on Netlify)
    const blobStore = getStore({
      name: 'invitatie-andreea-si-andrei',
      consistency: 'strong',
    });
    const storage = createNetlifyBlobsStorage(blobStore);

    return await handleApiRequest({
      request,
      storage,
      env: process.env,
    });
  } catch (err) {
    console.error('Netlify API error:', err);
    return new Response(
      JSON.stringify({
        error: 'Eroare internă de server la procesarea cererii.',
      }),
      {
        status: 500,
        headers: { 'Content-Type': 'application/json; charset=utf-8' },
      }
    );
  }
}

export const config = {
  path: '/api/*',
};
