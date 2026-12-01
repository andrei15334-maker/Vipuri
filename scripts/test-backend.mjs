/**
 * Automated end-to-end test for backend database, authentication, privacy,
 * visitor tracking, RSVP validation, dashboard analytics, and CSV export.
 */
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { createLocalServer } from '../server/local-server.mjs';

const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'invitatie-test-'));
const testDbPath = path.join(tmpDir, 'test.sqlite');

const env = {
  ADMIN_USERNAME: 'andreea.andrei',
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
  // 1. Health check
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

  // 4. RSVP validation checks
  const badRsvp = await fetch(`${baseUrl}/api/rsvp`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ status: 'accepted', fullName: 'A', hasCompanion: false }),
  });
  assert.equal(badRsvp.status, 400);

  // 5. Valid Accepted RSVP (with companion + 2 children + child menu)
  const accRes = await fetch(`${baseUrl}/api/rsvp`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      status: 'accepted',
      fullName: 'Popescu Maria',
      hasCompanion: true,
      companionName: 'Popescu Alexandru',
      hasChildren: true,
      childrenAges: ['2 ani', '6 ani'],
      wantsChildMenu: true,
      visitorId: v1,
    }),
  });
  assert.equal(accRes.status, 201);
  const accData = await accRes.json();
  assert.equal(accData.ok, true);
  assert.ok(accData.id);

  // 6. Valid Declined RSVP
  const decRes = await fetch(`${baseUrl}/api/rsvp`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      status: 'declined',
      fullName: 'Ionescu Ștefan',
      visitorId: v2,
    }),
  });
  assert.equal(decRes.status, 201);

  // 7. Login rejection with wrong password
  const badLogin = await fetch(`${baseUrl}/api/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ username: 'andreea.andrei', password: 'wrong' }),
  });
  assert.equal(badLogin.status, 401);

  // 8. Real login success + extract HttpOnly session cookie
  const goodLogin = await fetch(`${baseUrl}/api/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ username: 'andreea.andrei', password: 'TestPassword2027!' }),
  });
  assert.equal(goodLogin.status, 200);
  const setCookie = goodLogin.headers.get('set-cookie');
  assert.ok(setCookie && setCookie.includes('aa_admin_session='));
  const cookie = setCookie.split(';')[0];

  // 9. Dashboard analytics accuracy
  const dashRes = await fetch(`${baseUrl}/api/admin/dashboard`, {
    headers: { Cookie: cookie },
  });
  assert.equal(dashRes.status, 200);
  const dash = await dashRes.json();
  assert.equal(dash.stats.uniqueVisitors, 2);
  assert.equal(dash.stats.totalVisits, 3);
  assert.equal(dash.stats.acceptedResponses, 1);
  assert.equal(dash.stats.declinedResponses, 1);
  assert.equal(dash.stats.acceptedAdults, 2);
  assert.equal(dash.stats.companionsCount, 1);
  assert.equal(dash.stats.totalChildren, 2);
  assert.equal(dash.stats.childMenuRequests, 1);
  assert.equal(dash.stats.totalAttendingPeople, 4);
  assert.deepEqual(dash.acceptedList[0].childrenAges, ['2 ani', '6 ani']);

  // 10. CSV Export check
  const csvRes = await fetch(`${baseUrl}/api/admin/export.csv`, {
    headers: { Cookie: cookie },
  });
  assert.equal(csvRes.status, 200);
  const csvText = await csvRes.text();
  assert.ok(csvText.includes('Popescu Maria'));
  assert.ok(csvText.includes('Popescu Alexandru'));
  assert.ok(csvText.includes('Ionescu Ștefan'));

  // 11. Delete RSVP check
  const delRes = await fetch(`${baseUrl}/api/admin/rsvp/${accData.id}`, {
    method: 'DELETE',
    headers: { Cookie: cookie },
  });
  assert.equal(delRes.status, 200);

  const dashAfterDel = await (
    await fetch(`${baseUrl}/api/admin/dashboard`, { headers: { Cookie: cookie } })
  ).json();
  assert.equal(dashAfterDel.stats.acceptedResponses, 0);

  console.log('ALL BACKEND TESTS PASSED!');
} finally {
  server.close();
  sqlite.close();
  fs.rmSync(tmpDir, { recursive: true, force: true });
}
