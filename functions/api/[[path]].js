import { handleApiRequest } from '../_lib/backend.js';

function createD1Adapter(d1) {
  return {
    async all(sql, params = []) {
      const stmt = d1.prepare(sql);
      const bound = params.length ? stmt.bind(...params) : stmt;
      const result = await bound.all();
      return result?.results ?? [];
    },
    async first(sql, params = []) {
      const stmt = d1.prepare(sql);
      const bound = params.length ? stmt.bind(...params) : stmt;
      return await bound.first();
    },
    async run(sql, params = []) {
      const stmt = d1.prepare(sql);
      const bound = params.length ? stmt.bind(...params) : stmt;
      const res = await bound.run();
      return {
        lastInsertRowid: res?.meta?.last_row_id ?? null,
        changes: res?.meta?.changes ?? 0,
      };
    },
  };
}

export async function onRequest(context) {
  const { request, env } = context;
  if (!env?.DB) {
    return new Response(
      JSON.stringify({
        error:
          'Baza de date Cloudflare D1 (binding "DB") nu este configurata in setarile Cloudflare Pages.',
      }),
      {
        status: 500,
        headers: { 'Content-Type': 'application/json; charset=utf-8' },
      }
    );
  }

  const db = createD1Adapter(env.DB);
  return handleApiRequest({ request, db, env });
}
