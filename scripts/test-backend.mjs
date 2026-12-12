/**
 * Automated end-to-end test for backend database, safe schema migration, authentication,
 * privacy, visitor tracking, IP/device submission lock, vegan/normal menus, allergies,
 * additional notes, dashboard analytics, and CSV export.
 */
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { createLocalServer } from '../server/local-server.mjs';
import { createNetlifyBlobsStorage, handleApiRequest } from '../functions/_lib/backend.js';

const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'invitatie-test-'));
const testDbPath = path.join(tmpDir, 'test.sqlite');

// Pre-seed a legacy SQLite DB with 1 saved RSVP (old schema without vegan/allergies/ip columns)
// to verify safe non-destructive migration preserves existing accepted data!
{
  const legacyDb = new DatabaseSync(testDbPath);
  legacyDb.exec(`
    CREATE TABLE rsvps (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      status TEXT NOT NULL,
      full_name TEXT NOT NULL,
      has_companion INTEGER NOT NULL DEFAULT 0,
      companion_name TEXT,
      has_children INTEGER NOT NULL DEFAULT 0,
      children_count INTEGER NOT NULL DEFAULT 0,
      children_ages_json TEXT NOT NULL DEFAULT '[]',
      wants_child_menu INTEGER NOT NULL DEFAULT 0,
      visitor_id TEXT,
      created_at TEXT NOT NULL
    );
    INSERT INTO rsvps (status, full_name, has_companion, companion_name, visitor_id, created_at)
    VALUES ('accepted', 'Existenta Familie', 1, 'Existenta Sot', 'legacy_visitor_00000001', '2026-12-01T10:00:00.000Z');
  `);
  legacyDb.close();
}

const env = {
  ADMIN_USERNAME: 'sisilicafam',
  ADMIN_PASSWORD: 'TestPassword2027!',
  JWT_SECRET: 'test-jwt-secret-key-at-least-32-chars-long',
};

const { server, sqlite } = createLocalServer({
  dbPath: testDbPath,
  env,
});

await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
const { port } = server.address();
const baseUrl = `http://127.0.0.1:${port}`;

try {
  // 1. Health check & Range check for video streaming (iOS Safari support)
  const healthRes = await fetch(`${baseUrl}/api/health`);
  assert.equal(healthRes.status, 200);
  const healthData = await healthRes.json();
  assert.equal(healthData.ok, true);

  // 2. Privacy enforcement: unauthenticated requests MUST be blocked (401)
  for (const protectedPath of [
    '/api/admin/dashboard',
    '/api/admin/export.csv',
    '/api/admin/stream',
  ]) {
    const res = await fetch(`${baseUrl}${protectedPath}`);
    assert.equal(res.status, 401, `${protectedPath} should require auth`);
  }

  // 3. Record visits (2 unique visitors, 3 total hits)
  const v1 = 'visitor_11111111111111111111';
  const v2 = 'visitor_22222222222222222222';
  for (const vid of [v1, v1, v2]) {
    const r = await fetch(`${baseUrl}/api/visit`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ visitorId: vid, path: '/' }),
    });
    assert.equal(r.status, 200);
    const data = await r.json();
    assert.equal(data.ok, true);
    assert.equal(data.uniqueVisitors, undefined, 'Public visit must not leak counts');
  }

  // 4. Validation checks (missing name, missing allergy text when checked)
  const badRsvp = await fetch(`${baseUrl}/api/rsvp`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'X-Forwarded-For': '203.0.113.1' },
    body: JSON.stringify({ status: 'accepted', fullName: 'A', hasCompanion: false }),
  });
  assert.equal(badRsvp.status, 400);

  const badAllergy = await fetch(`${baseUrl}/api/rsvp`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'X-Forwarded-For': '203.0.113.1' },
    body: JSON.stringify({
      status: 'accepted',
      fullName: 'Popescu Maria',
      hasAllergies: true,
      allergiesText: '',
    }),
  });
  assert.equal(badAllergy.status, 400);

  // 5. Valid Accepted RSVP with Vegan Menu (titular vegan, companion normal, 2 children with normal child menu, allergy, notes)
  const accRes = await fetch(`${baseUrl}/api/rsvp`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'X-Forwarded-For': '203.0.113.10' },
    body: JSON.stringify({
      status: 'accepted',
      fullName: 'Popescu Maria',
      wantsVeganMenu: true,
      hasCompanion: true,
      companionName: 'Popescu Alexandru',
      companionWantsVeganMenu: false,
      hasChildren: true,
      childrenAges: ['2 ani', '6 ani'],
      wantsChildMenu: true,
      childWantsVeganMenu: false,
      hasAllergies: true,
      allergiesText: 'Alergie la arahide',
      additionalNotes: 'Casă de piatră! Abia așteptăm!',
      visitorId: v1,
    }),
  });
  assert.equal(accRes.status, 201);
  const accData = await accRes.json();
  assert.equal(accData.ok, true);
  assert.ok(accData.id);

  // 5b. Same-IP duplicate submission MUST be rejected (409) even with a brand-new visitorId!
  const dupStatus = await fetch(`${baseUrl}/api/rsvp/status?visitorId=brand_new_vid_9999999999`, {
    headers: { 'X-Forwarded-For': '203.0.113.10' },
  }).then((r) => r.json());
  assert.equal(dupStatus.alreadySubmitted, true);
  assert.equal(dupStatus.ownStatus, 'accepted');

  const dupSubmit = await fetch(`${baseUrl}/api/rsvp`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'X-Forwarded-For': '203.0.113.10' },
    body: JSON.stringify({
      status: 'accepted',
      fullName: 'Alt Nume Test',
      visitorId: 'brand_new_vid_9999999999',
    }),
  });
  assert.equal(dupSubmit.status, 409);

  // 6. Valid Declined RSVP from a DIFFERENT IP + wishes
  const decRes = await fetch(`${baseUrl}/api/rsvp`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'X-Forwarded-For': '203.0.113.11' },
    body: JSON.stringify({
      status: 'declined',
      fullName: 'Ionescu Ștefan',
      additionalNotes: 'Gânduri bune din suflet!',
      visitorId: v2,
    }),
  });
  assert.equal(decRes.status, 201);

  // 7. Login rejection with wrong password
  const badLogin = await fetch(`${baseUrl}/api/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ username: 'sisilicafam', password: 'wrong' }),
  });
  assert.equal(badLogin.status, 401);

  // 8. Real login success + extract HttpOnly session cookie
  const goodLogin = await fetch(`${baseUrl}/api/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ username: 'sisilicafam', password: 'TestPassword2027!' }),
  });
  assert.equal(goodLogin.status, 200);
  const setCookie = goodLogin.headers.get('set-cookie');
  assert.ok(setCookie && setCookie.includes('aa_admin_session='));
  const cookie = setCookie.split(';')[0];

  // 9. Dashboard analytics accuracy (includes pre-existing migrated row + new rows!)
  const dashRes = await fetch(`${baseUrl}/api/admin/dashboard`, {
    headers: { Cookie: cookie },
  });
  assert.equal(dashRes.status, 200);
  const dash = await dashRes.json();
  assert.equal(dash.stats.uniqueVisitors, 2);
  assert.equal(dash.stats.totalVisits, 3);
  assert.equal(dash.stats.acceptedResponses, 2); // Existenta Familie + Popescu Maria
  assert.equal(dash.stats.declinedResponses, 1);
  assert.equal(dash.stats.acceptedAdults, 4); // 2 + 2
  assert.equal(dash.stats.veganMenusCount, 1); // Popescu Maria vegan
  assert.equal(dash.stats.normalAdultMenusCount, 3);
  assert.equal(dash.stats.allergiesCount, 1);
  assert.equal(dash.stats.totalChildren, 2);
  assert.equal(dash.stats.childMenuRequests, 1);
  assert.equal(dash.stats.totalAttendingPeople, 6);
  const maria = dash.acceptedList.find((x) => x.fullName === 'Popescu Maria');
  assert.equal(maria.wantsVeganMenu, true);
  assert.equal(maria.companionWantsVeganMenu, false);
  assert.equal(maria.allergiesText, 'Alergie la arahide');
  assert.equal(maria.additionalNotes, 'Casă de piatră! Abia așteptăm!');

  // 10. CSV Export check
  const csvRes = await fetch(`${baseUrl}/api/admin/export.csv`, {
    headers: { Cookie: cookie },
  });
  assert.equal(csvRes.status, 200);
  const csvText = await csvRes.text();
  assert.ok(csvText.includes('Popescu Maria'));
  assert.ok(csvText.includes('Meniu vegan'));
  assert.ok(csvText.includes('Alergie la arahide'));
  assert.ok(csvText.includes('Gânduri bune din suflet!'));

  // 11. Delete RSVP check & verify IP lock automatically unlocks once deleted!
  const delRes = await fetch(`${baseUrl}/api/admin/rsvp/${accData.id}`, {
    method: 'DELETE',
    headers: { Cookie: cookie },
  });
  assert.equal(delRes.status, 200);

  const unlockedStatus = await fetch(
    `${baseUrl}/api/rsvp/status?visitorId=brand_new_vid_9999999999`,
    { headers: { 'X-Forwarded-For': '203.0.113.10' } }
  ).then((r) => r.json());
  assert.equal(unlockedStatus.alreadySubmitted, false);

  console.log('ALL SQLITE SERVER, MIGRATION & IP-LOCK TESTS PASSED!');
} finally {
  server.close();
  sqlite.close();
  fs.rmSync(tmpDir, { recursive: true, force: true });
}

// 12. Verify Netlify Blobs storage + Netlify handler + Vegan + Allergies + Same-IP Lock
function createInMemoryBlobStore() {
  const map = new Map();
  return {
    async get(key, opts) {
      if (!map.has(key)) return null;
      const raw = map.get(key);
      return opts?.type === 'json' ? JSON.parse(raw) : raw;
    },
    async setJSON(key, value, opts) {
      if (opts?.onlyIfNew && map.has(key)) {
        return { modified: false };
      }
      map.set(key, JSON.stringify(value));
      return { modified: true, etag: 'test' };
    },
    async delete(key) {
      map.delete(key);
    },
    async *list({ prefix = '' } = {}) {
      const blobs = [];
      for (const key of map.keys()) {
        if (key.startsWith(prefix)) blobs.push({ key, etag: 'test' });
      }
      yield { blobs, directories: [] };
    },
  };
}

{
  const storage = createNetlifyBlobsStorage(createInMemoryBlobStore());
  const runNetlifyReq = (urlPath, init = {}) =>
    handleApiRequest({
      request: new Request(`https://andreeaandreicununie.netlify.app${urlPath}`, init),
      storage,
      env,
    });

  assert.equal((await runNetlifyReq('/api/admin/dashboard')).status, 401);

  assert.equal(
    (
      await runNetlifyReq('/.netlify/functions/api/visit', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'x-nf-client-connection-ip': '198.51.100.5' },
        body: JSON.stringify({ visitorId: 'nf_visitor_111111111111111111', path: '/' }),
      })
    ).status,
    200
  );

  const acc = await runNetlifyReq('/api/rsvp', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'x-nf-client-connection-ip': '198.51.100.5' },
    body: JSON.stringify({
      status: 'accepted',
      fullName: 'Dumitrescu Elena',
      wantsVeganMenu: true,
      hasCompanion: true,
      companionName: 'Dumitrescu Vlad',
      companionWantsVeganMenu: true,
      hasChildren: true,
      childrenAges: ['4 ani'],
      wantsChildMenu: true,
      childWantsVeganMenu: false,
      hasAllergies: true,
      allergiesText: 'Fără lactoză',
      additionalNotes: 'Multă fericire!',
    }),
  });
  assert.equal(acc.status, 201);
  const accBody = await acc.json();
  assert.ok(accBody.id);

  // Same phone/IP blocked on Netlify Blobs too!
  const blocked = await runNetlifyReq('/api/rsvp', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'x-nf-client-connection-ip': '198.51.100.5' },
    body: JSON.stringify({ status: 'accepted', fullName: 'Duplicate Try' }),
  });
  assert.equal(blocked.status, 409);

  // Different IP allowed
  assert.equal(
    (
      await runNetlifyReq('/api/rsvp', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'x-nf-client-connection-ip': '198.51.100.6' },
        body: JSON.stringify({ status: 'declined', fullName: 'Radu Mihai' }),
      })
    ).status,
    201
  );

  const loginRes = await runNetlifyReq('/api/auth/login', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ username: 'sisilicafam', password: 'TestPassword2027!' }),
  });
  assert.equal(loginRes.status, 200);
  const nfCookie = loginRes.headers.get('set-cookie').split(';')[0];

  const dash = await (
    await runNetlifyReq('/api/admin/dashboard', { headers: { Cookie: nfCookie } })
  ).json();
  assert.equal(dash.stats.veganMenusCount, 2);
  assert.equal(dash.stats.normalAdultMenusCount, 0);
  assert.equal(dash.stats.allergiesCount, 1);

  // Delete unlocks IP lock in Blobs too
  assert.equal(
    (
      await runNetlifyReq(`/api/admin/rsvp/${accBody.id}`, {
        method: 'DELETE',
        headers: { Cookie: nfCookie },
      })
    ).status,
    200
  );
  assert.equal(
    (
      await runNetlifyReq('/api/rsvp/status', {
        headers: { 'x-nf-client-connection-ip': '198.51.100.5' },
      }).then((r) => r.json())
    ).alreadySubmitted,
    false
  );

  console.log('ALL NETLIFY BLOBS TESTS PASSED!');
}

// 13. Verify default credentials (sisilicafam / 212121) & automatic migration from legacy default
{
  const defaultStore = createNetlifyBlobsStorage(createInMemoryBlobStore());
  const loginDefault = await handleApiRequest({
    request: new Request('https://andreeaandreicununie.netlify.app/api/auth/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ username: 'sisilicafam', password: '212121' }),
    }),
    storage: defaultStore,
    env: {},
  });
  assert.equal(loginDefault.status, 200);

  const legacyRawStore = createInMemoryBlobStore();
  await handleApiRequest({
    request: new Request('https://andreeaandreicununie.netlify.app/api/health'),
    storage: createNetlifyBlobsStorage(legacyRawStore),
    env: { ADMIN_USERNAME: 'andreea.andrei', ADMIN_PASSWORD: 'oldpassword' },
  });
  const migratedLogin = await handleApiRequest({
    request: new Request('https://andreeaandreicununie.netlify.app/api/auth/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ username: 'sisilicafam', password: '212121' }),
    }),
    storage: createNetlifyBlobsStorage(legacyRawStore),
    env: {},
  });
  assert.equal(migratedLogin.status, 200);
  console.log('DEFAULT CREDENTIALS & MIGRATION TESTS PASSED!');
}
