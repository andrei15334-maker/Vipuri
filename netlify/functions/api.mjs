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

function canUseStrongConsistency() {
  try {
    const raw = globalThis.netlifyBlobsContext || process.env.NETLIFY_BLOBS_CONTEXT;
    if (!raw || typeof raw !== 'string') return false;
    const decoded = JSON.parse(Buffer.from(raw, 'base64').toString('utf8'));
    return Boolean(decoded?.uncachedEdgeURL || !decoded?.edgeURL);
  } catch {
    return false;
  }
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
        supportsSse: false,
      });
    }

    const storeOptions = canUseStrongConsistency()
      ? { name: 'invitatie-andreea-si-andrei', consistency: 'strong' }
      : { name: 'invitatie-andreea-si-andrei' };

    try {
      const blobStore = getStore(storeOptions);
      return await handleApiRequest({
        request,
        storage: createNetlifyBlobsStorage(blobStore),
        env: process.env,
        supportsSse: false,
      });
    } catch (blobErr) {
      if (blobErr?.name === 'BlobsConsistencyError') {
        const fallbackStore = getStore({ name: 'invitatie-andreea-si-andrei' });
        return await handleApiRequest({
          request,
          storage: createNetlifyBlobsStorage(fallbackStore),
          env: process.env,
          supportsSse: false,
        });
      }
      throw blobErr;
    }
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
