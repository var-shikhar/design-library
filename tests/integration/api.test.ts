import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { deflateSync } from 'node:zlib';
import type { FastifyInstance } from 'fastify';
import { freshDb, TEST_DB_URL } from '../helpers/db.ts';
import { startFixtureServer, type FixtureServer } from '../helpers/fixtures.ts';
import type { Db } from '#core/db/index.ts';
import { loadConfig, type Config } from '#core/config.ts';
import { createStorage } from '#core/storage/index.ts';
import { SYSTEM, type Actor } from '#core/context.ts';
import type { Runtime } from '#core/bootstrap.ts';
import { Worker } from '#core/worker.ts';
import { closeBrowser } from '#core/capture/browser.ts';
import { seedTaxonomy } from '#core/seed.ts';
import { buildServer } from '../../apps/api/src/server.ts';

const ADMIN_KEY = 'test-bootstrap-admin-key-0123456789';
const PASSWORD = 'correct horse battery staple';
let db: Db;
let rt: Runtime;
let app: FastifyInstance;
let site: FixtureServer;
let agentKey = '';
let readerKey = '';
let curatorCookie = '';
let curatorCsrf = '';
let referenceId = '';

function runtime(config: Config): Runtime {
  const storage = createStorage(config.storage);
  return { config, db, storage, ctx: (actor: Actor = SYSTEM) => ({ db, storage, config, actor }), close: async () => {} };
}
const bearer = (key: string) => ({ authorization: `Bearer ${key}` });

/** A tiny valid PNG, built here so the test needs no binary fixture. */
function png(w = 4, h = 4): Buffer {
  const crcTable = Array.from({ length: 256 }, (_, n) => { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; return c >>> 0; });
  const crc = (b: Buffer) => { let c = 0xffffffff; for (const x of b) c = crcTable[(c ^ x) & 0xff] ^ (c >>> 8); return (c ^ 0xffffffff) >>> 0; };
  const chunk = (type: string, data: Buffer) => {
    const len = Buffer.alloc(4); len.writeUInt32BE(data.length);
    const body = Buffer.concat([Buffer.from(type), data]);
    const c = Buffer.alloc(4); c.writeUInt32BE(crc(body));
    return Buffer.concat([len, body, c]);
  };
  const ihdr = Buffer.alloc(13); ihdr.writeUInt32BE(w, 0); ihdr.writeUInt32BE(h, 4); ihdr[8] = 8; ihdr[9] = 2;
  const raw = Buffer.alloc((w * 3 + 1) * h, 0x80); for (let y = 0; y < h; y++) raw[y * (w * 3 + 1)] = 0;
  return Buffer.concat([Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]), chunk('IHDR', ihdr), chunk('IDAT', deflateSync(raw)), chunk('IEND', Buffer.alloc(0))]);
}
function multipart(fields: Record<string, string>, file: { name: string; type: string; body: Buffer }) {
  const boundary = '----adltest' + Math.random().toString(16).slice(2);
  const parts: Buffer[] = [];
  for (const [k, v] of Object.entries(fields)) parts.push(Buffer.from(`--${boundary}\r\nContent-Disposition: form-data; name="${k}"\r\n\r\n${v}\r\n`));
  parts.push(Buffer.from(`--${boundary}\r\nContent-Disposition: form-data; name="file"; filename="${file.name}"\r\nContent-Type: ${file.type}\r\n\r\n`), file.body, Buffer.from(`\r\n--${boundary}--\r\n`));
  return { payload: Buffer.concat(parts), headers: { 'content-type': `multipart/form-data; boundary=${boundary}` } };
}

before(async () => {
  db = await freshDb();
  const dir = await mkdtemp(path.join(tmpdir(), 'dil-api-'));
  const config = loadConfig({ ...process.env, DATABASE_URL: TEST_DB_URL, DIL_STORAGE_DIR: dir, DIL_ALLOW_PRIVATE_HOSTS: '127.0.0.1', DIL_CAPTURE_POLITENESS_MS: '0', DIL_CAPTURE_TIMEOUT_MS: '15000', DIL_PUBLIC_URL: 'https://adl.test', DIL_BOOTSTRAP_ADMIN_KEY: ADMIN_KEY, DIL_PUBLIC_READ: 'true' });
  rt = runtime(config);
  await seedTaxonomy(rt.ctx());
  site = await startFixtureServer('halden-rowe');
  app = await buildServer(rt);
});
after(async () => { await app.close(); await site.close(); await closeBrowser(); await db.end(); });

test('health, headers, unknown routes and error shapes', async () => {
  const h = await app.inject({ method: 'GET', url: '/api/v1/health' });
  assert.equal(h.statusCode, 200);
  assert.equal(h.json().ok, true);
  assert.equal(typeof h.json().waiting_for_review.discover_cards, 'number', 'health shows how many items wait for review');
  assert.equal(h.json().database, 'up');
  assert.equal(h.headers['cache-control'], 'no-store', 'API answers must not be kept by a CDN in front');
  assert.equal(h.headers['x-content-type-options'], 'nosniff');
  const live = await app.inject({ method: 'GET', url: '/healthz' });
  assert.equal(live.statusCode, 200);
  assert.equal(live.json().ok, true);
  assert.match(String(h.headers['content-security-policy']), /frame-ancestors 'none'/);
  const nf = await app.inject({ method: 'GET', url: '/api/v1/nothing-here' });
  assert.equal(nf.statusCode, 404);
  assert.equal(nf.json().error.code, 'not_found');
  const bad = await app.inject({ method: 'GET', url: '/api/v1/search?limit=999' });
  assert.equal(bad.statusCode, 400);
  assert.equal(bad.json().error.code, 'bad_request');
  assert.ok(bad.json().error.details.some((d: any) => d.path === 'limit'));
  const missing = await app.inject({ method: 'GET', url: '/api/v1/components/CMP-9999' });
  assert.equal(missing.statusCode, 404);
});

test('health reports a database that is not reachable as 503, and /healthz stays up', async () => {
  const down = runtime(loadConfig({ ...process.env, DATABASE_URL: TEST_DB_URL }));
  const brokenDb = { query: async () => { throw new Error('connection refused'); } } as unknown as Db;
  const srv = await buildServer({ ...down, db: brokenDb, ctx: (actor: Actor = SYSTEM) => ({ db: brokenDb, storage: down.storage, config: down.config, actor }) });
  try {
    const h = await srv.inject({ method: 'GET', url: '/api/v1/health' });
    assert.equal(h.statusCode, 503);
    assert.equal(h.json().error.code, 'unavailable');
    assert.equal(h.headers['retry-after'], '5');
    assert.equal((await srv.inject({ method: 'GET', url: '/healthz' })).statusCode, 200);
  } finally { await srv.close(); }
});

test('admin key manages users and keys; bad keys and low roles are refused', async () => {
  const bogus = await app.inject({ method: 'GET', url: '/api/v1/search', headers: bearer('adl_00000000_nope') });
  assert.equal(bogus.statusCode, 401);
  const anonAdmin = await app.inject({ method: 'GET', url: '/api/v1/admin/users' });
  assert.equal(anonAdmin.statusCode, 403);

  const u = await app.inject({ method: 'POST', url: '/api/v1/admin/users', headers: bearer(ADMIN_KEY), payload: { email: 'Cura@Example.test', name: 'Cura', role: 'curator', password: PASSWORD } });
  assert.equal(u.statusCode, 201, u.body);
  assert.equal(u.json().email, 'cura@example.test');
  assert.equal(u.json().password_hash, undefined);
  const weak = await app.inject({ method: 'POST', url: '/api/v1/admin/users', headers: bearer(ADMIN_KEY), payload: { email: 'w@example.test', password: 'short' } });
  assert.equal(weak.statusCode, 400);
  const dup = await app.inject({ method: 'POST', url: '/api/v1/admin/users', headers: bearer(ADMIN_KEY), payload: { email: 'cura@example.test', password: PASSWORD } });
  assert.equal(dup.statusCode, 409);

  const k = await app.inject({ method: 'POST', url: '/api/v1/admin/api-keys', headers: bearer(ADMIN_KEY), payload: { name: 'test agent', role: 'agent' } });
  assert.equal(k.statusCode, 201);
  agentKey = k.json().key;
  assert.match(agentKey, /^adl_[0-9a-f]{8}_/);
  readerKey = (await app.inject({ method: 'POST', url: '/api/v1/admin/api-keys', headers: bearer(ADMIN_KEY), payload: { name: 'reader', role: 'reader' } })).json().key;
  const keys = await app.inject({ method: 'GET', url: '/api/v1/admin/api-keys', headers: bearer(ADMIN_KEY) });
  assert.ok(!keys.body.includes(agentKey), 'stored keys never come back');
  assert.ok(!keys.body.includes('"hash"'));

  const asAgent = await app.inject({ method: 'GET', url: '/api/v1/admin/users', headers: bearer(agentKey) });
  assert.equal(asAgent.statusCode, 403);
  const readerImport = await app.inject({ method: 'POST', url: '/api/v1/imports/url', headers: bearer(readerKey), payload: { url: `${site.url}/` } });
  assert.equal(readerImport.statusCode, 403);
});

test('sign-in: cookie session, CSRF on writes, lockout message, sign-out', async () => {
  const wrong = await app.inject({ method: 'POST', url: '/api/v1/auth/login', payload: { email: 'cura@example.test', password: 'not the password!!' } });
  const unknown = await app.inject({ method: 'POST', url: '/api/v1/auth/login', payload: { email: 'nobody@example.test', password: 'not the password!!' } });
  assert.equal(wrong.statusCode, 401);
  assert.equal(unknown.statusCode, 401);
  assert.equal(wrong.json().error.message, unknown.json().error.message, 'same message whether or not the email exists');

  const ok = await app.inject({ method: 'POST', url: '/api/v1/auth/login', payload: { email: 'cura@example.test', password: PASSWORD } });
  assert.equal(ok.statusCode, 200, ok.body);
  const setCookie = String(ok.headers['set-cookie']);
  assert.match(setCookie, /adl_session=[^;]+; Path=\/; HttpOnly; SameSite=Strict/);
  assert.match(setCookie, /; Secure/, 'https base URL means Secure cookies');
  curatorCookie = setCookie.split(';')[0];
  curatorCsrf = ok.json().csrf_token;
  assert.equal(ok.json().user.role, 'curator');

  const me = await app.inject({ method: 'GET', url: '/api/v1/auth/me', headers: { cookie: curatorCookie } });
  assert.equal(me.json().email, 'cura@example.test');
  assert.equal(me.json().csrf_token, curatorCsrf);

  const noCsrf = await app.inject({ method: 'POST', url: '/api/v1/relations', headers: { cookie: curatorCookie }, payload: {} });
  assert.equal(noCsrf.statusCode, 403);
  assert.equal(noCsrf.json().error.code, 'csrf');

  // A second session, signed out again, no longer works.
  const other = await app.inject({ method: 'POST', url: '/api/v1/auth/login', payload: { email: 'cura@example.test', password: PASSWORD } });
  const otherCookie = String(other.headers['set-cookie']).split(';')[0];
  const out = await app.inject({ method: 'POST', url: '/api/v1/auth/logout', headers: { cookie: otherCookie, 'x-csrf-token': other.json().csrf_token } });
  assert.equal(out.statusCode, 200);
  const after = await app.inject({ method: 'GET', url: '/api/v1/auth/me', headers: { cookie: otherCookie } });
  assert.equal(after.statusCode, 401);
});

test('import over REST, review as a curator, then read it back', async () => {
  const imp = await app.inject({ method: 'POST', url: '/api/v1/imports/url', headers: bearer(agentKey), payload: { url: `${site.url}/`, options: { engine: 'static', maxPages: 1, is_sample: true } } });
  assert.equal(imp.statusCode, 202, imp.body);
  await new Worker(rt.ctx(), { log: () => {} }).drain();
  const st = await app.inject({ method: 'GET', url: `/api/v1/imports/${imp.json().id}`, headers: bearer(agentKey) });
  assert.equal(st.json().status, 'completed', st.body);
  referenceId = st.json().reference.id;

  // Not approved yet: hidden from anonymous readers and agents, visible to curators.
  assert.equal((await app.inject({ method: 'GET', url: `/api/v1/references/${referenceId}` })).statusCode, 404);
  const queue = await app.inject({ method: 'GET', url: '/api/v1/reviews?type=reference', headers: { cookie: curatorCookie } });
  const filtered = await app.inject({ method: 'GET', url: '/api/v1/reviews?status=pending_review,needs_revision&limit=5&offset=0', headers: { cookie: curatorCookie } });
  assert.equal(filtered.statusCode, 200, filtered.body);
  assert.ok(queue.json().items.some((i: any) => i.id === referenceId));
  assert.equal((await app.inject({ method: 'GET', url: '/api/v1/reviews', headers: bearer(agentKey) })).statusCode, 403);

  const patch = await app.inject({ method: 'PATCH', url: `/api/v1/references/${referenceId}`, headers: { cookie: curatorCookie, 'x-csrf-token': curatorCsrf }, payload: { primary_world: 'editorial', industries: ['architecture-interior'] } });
  assert.equal(patch.statusCode, 200, patch.body);
  const agentApprove = await app.inject({ method: 'POST', url: `/api/v1/reviews/${referenceId}/approve`, headers: bearer(agentKey), payload: {} });
  assert.equal(agentApprove.statusCode, 403, 'agents cannot publish');
  const rejectNoNote = await app.inject({ method: 'POST', url: `/api/v1/reviews/${referenceId}/reject`, headers: { cookie: curatorCookie, 'x-csrf-token': curatorCsrf }, payload: {} });
  assert.equal(rejectNoNote.statusCode, 400);
  const approve = await app.inject({ method: 'POST', url: `/api/v1/reviews/${referenceId}/approve`, headers: { cookie: curatorCookie, 'x-csrf-token': curatorCsrf }, payload: { note: 'checked' } });
  assert.equal(approve.statusCode, 200, approve.body);

  const ref = await app.inject({ method: 'GET', url: `/api/v1/references/${referenceId}?detail_level=2` });
  assert.equal(ref.statusCode, 200, ref.body);
  assert.equal(ref.json().id, referenceId);
  assert.ok(!/base64,|data:image/.test(ref.body));
  const refs = await app.inject({ method: 'GET', url: '/api/v1/references?world=editorial' });
  assert.ok(refs.json().items.some((r: any) => r.id === referenceId), refs.body);
  const hist = await app.inject({ method: 'GET', url: `/api/v1/reviews/${referenceId}/history`, headers: { cookie: curatorCookie } });
  assert.ok(hist.json().items.some((e: any) => e.to_status === 'approved' && e.note === 'checked'), hist.body);
});

test('manual component with an uploaded image; media follows the item\'s visibility', async () => {
  const headers = { cookie: curatorCookie, 'x-csrf-token': curatorCsrf };
  const c = await app.inject({ method: 'POST', url: '/api/v1/components', headers, payload: { name: 'Sample hero', category: 'hero', reference_id: referenceId, is_sample: true } });
  assert.equal(c.statusCode, 201, c.body);
  const id = c.json().id;
  const mp = multipart({ viewport: 'desktop' }, { name: 'hero.png', type: 'image/png', body: png() });
  const up = await app.inject({ method: 'POST', url: `/api/v1/components/${id}/images`, headers: { ...headers, ...mp.headers }, payload: mp.payload });
  assert.equal(up.statusCode, 201, up.body);
  const key = up.json().key as string;

  const notPng = multipart({}, { name: 'x.png', type: 'image/png', body: Buffer.from('<script>alert(1)</script>') });
  const rejected = await app.inject({ method: 'POST', url: `/api/v1/components/${id}/images`, headers: { ...headers, ...notPng.headers }, payload: notPng.payload });
  assert.equal(rejected.statusCode, 415);

  // Pending: only curators can fetch the file.
  assert.equal((await app.inject({ method: 'GET', url: `/media/${key}` })).statusCode, 404);
  const asCurator = await app.inject({ method: 'GET', url: `/media/${key}`, headers: { cookie: curatorCookie } });
  assert.equal(asCurator.statusCode, 200);
  assert.match(String(asCurator.headers['content-type']), /^image\//);
  assert.equal(asCurator.headers['cache-control'], 'private, no-store');

  const ok = await app.inject({ method: 'POST', url: `/api/v1/reviews/${id}/approve`, headers, payload: {} });
  assert.equal(ok.statusCode, 200, ok.body);
  const pub = await app.inject({ method: 'GET', url: `/media/${key}` });
  assert.equal(pub.statusCode, 200);
  assert.equal(pub.headers['x-content-type-options'], 'nosniff');

  const comp = await app.inject({ method: 'GET', url: `/api/v1/components/${id}?viewport=desktop` });
  assert.equal(comp.statusCode, 200, comp.body);
  assert.ok(comp.body.includes(`https://adl.test/media/${key}`));
  const search = await app.inject({ method: 'GET', url: '/api/v1/components?q=hero&compact=true' });
  assert.ok(search.json().items.some((r: any) => r.id === id));

  // Page snapshots and anything outside the stored images never leave through /media.
  const snap = await db.query(`SELECT storage_key FROM artifacts WHERE owner_id=$1 AND media_type NOT LIKE 'image/%' LIMIT 1`, [referenceId]);
  if (snap.rows[0]) assert.equal((await app.inject({ method: 'GET', url: `/media/${snap.rows[0].storage_key}`, headers: { cookie: curatorCookie } })).statusCode, 404);
  // "/media/../../etc/passwd" normalises to /etc/passwd, which is a portal route, never the file.
  for (const url of ['/media/../../etc/passwd', '/media/%2e%2e/%2e%2e/etc/passwd', '/media/..%2f..%2fetc%2fpasswd']) {
    const res = await app.inject({ method: 'GET', url });
    assert.ok(!res.body.includes('root:'), `${url} leaks no file`);
    assert.ok(res.statusCode === 404 || /text\/html/.test(String(res.headers['content-type'])), `${url} → ${res.statusCode}`);
  }
});

test('relations, segments and audit over REST', async () => {
  const headers = { cookie: curatorCookie, 'x-csrf-token': curatorCsrf };
  const segs = await app.inject({ method: 'GET', url: `/api/v1/references/${referenceId}/segments`, headers });
  assert.equal(segs.statusCode, 200, segs.body);
  assert.ok(Array.isArray(segs.json().items));
  const audit = await app.inject({ method: 'GET', url: '/api/v1/admin/audit?limit=200', headers: bearer(ADMIN_KEY) });
  const actions = audit.json().items.map((a: any) => a.action);
  for (const a of ['user.created', 'api_key.created', 'auth.login', 'auth.login_failed', 'reference.approve']) assert.ok(actions.includes(a), `${a} in ${actions}`);
  const worlds = await app.inject({ method: 'GET', url: '/api/v1/worlds' });
  assert.equal(worlds.json().items.length, 16);
  const tax = await app.inject({ method: 'GET', url: '/api/v1/taxonomy?kind=component_category' });
  assert.ok(tax.json().items.some((t: any) => t.slug === 'hero'));
});

test('private mode and rate limits', async () => {
  const priv = await buildServer(runtime(loadConfig({ ...process.env, DATABASE_URL: TEST_DB_URL, DIL_PUBLIC_READ: 'false', DIL_BOOTSTRAP_ADMIN_KEY: ADMIN_KEY })), { rateLimit: 3 });
  try {
    assert.equal((await priv.inject({ method: 'GET', url: '/api/v1/search' })).statusCode, 401);
    assert.equal((await priv.inject({ method: 'GET', url: '/api/v1/health' })).statusCode, 200);
    const codes: number[] = [];
    for (let i = 0; i < 5; i++) codes.push((await priv.inject({ method: 'GET', url: '/api/v1/worlds', headers: bearer(readerKey) })).statusCode);
    assert.deepEqual(codes.slice(0, 3), [200, 200, 200]);
    assert.equal(codes[4], 429);
  } finally { await priv.close(); }
});

test('serves the portal with its own page policy, and keeps API and missing files as JSON 404s', async () => {
  const { writeFile, mkdir } = await import('node:fs/promises');
  const dist = await mkdtemp(path.join(tmpdir(), 'adl-web-'));
  await mkdir(path.join(dist, 'assets'));
  await writeFile(path.join(dist, 'index.html'), '<!doctype html><div id="root"></div><script type="module" src="/assets/app.js"></script>');
  await writeFile(path.join(dist, 'assets', 'app.js'), 'console.log(1)');
  await mkdir(path.join(dist, 'demos'));
  await writeFile(path.join(dist, 'demos', 'x.html'), '<!doctype html><title>x</title><script src="base.js"></script>');
  await writeFile(path.join(dist, 'demos', 'base.css'), 'body{}');
  const portal = await buildServer(rt, { webDist: dist, logger: false });
  try {
    for (const url of ['/', '/curation', '/item/REF-0001']) {
      const res = await portal.inject({ method: 'GET', url });
      assert.equal(res.statusCode, 200, url);
      assert.match(String(res.headers['content-type']), /text\/html/);
      assert.match(String(res.headers['content-security-policy']), /script-src 'self'/);
      assert.match(String(res.headers['content-security-policy']), /frame-ancestors 'none'/);
    }
    const js = await portal.inject({ method: 'GET', url: '/assets/app.js' });
    assert.equal(js.statusCode, 200);
    assert.match(String(js.headers['content-type']), /javascript/);
    for (const url of ['/assets/old-build.js', '/favicon.ico', '/api/v1/nope', '/media/nope.png']) {
      const res = await portal.inject({ method: 'GET', url });
      assert.equal(res.statusCode === 404 || res.statusCode === 401, true, `${url} → ${res.statusCode}`);
      assert.doesNotMatch(String(res.headers['content-type']), /text\/html/, url);
    }
    const api = await portal.inject({ method: 'GET', url: '/api/v1/health' });
    assert.match(String(api.headers['content-security-policy']), /default-src 'none'/);
    // A repeat visit gets "304 not changed" with no content type; the page must keep its own rules,
    // or the browser blocks every script and style (the "open in a new tab needs a reload" bug).
    const first = await portal.inject({ method: 'GET', url: '/demos/x.html' });
    assert.equal(first.statusCode, 200);
    const again = await portal.inject({ method: 'GET', url: '/demos/x.html', headers: { 'if-none-match': String(first.headers.etag) } });
    assert.equal(again.statusCode, 304);
    for (const res of [first, again]) {
      assert.match(String(res.headers['content-security-policy']), /script-src 'self'/);
      assert.match(String(res.headers['content-security-policy']), /frame-ancestors 'self'/);
    }
    const css = await portal.inject({ method: 'GET', url: '/demos/base.css?v=2' });
    assert.match(String(css.headers['content-security-policy']), /default-src 'none'; frame-ancestors 'none'/);
  } finally { await portal.close(); }
});
