import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import type { FastifyInstance } from 'fastify';
import { freshDb, TEST_DB_URL } from '../helpers/db.ts';
import type { Db } from '#core/db/index.ts';
import { loadConfig } from '#core/config.ts';
import { createStorage } from '#core/storage/index.ts';
import { SYSTEM, type Actor } from '#core/context.ts';
import type { Runtime } from '#core/bootstrap.ts';
import { Worker } from '#core/worker.ts';
import { getImport } from '#core/services/imports.ts';
import { TINY_PNG } from '../helpers/zip.ts';
import { buildServer } from '../../apps/api/src/server.ts';

// First-owner setup, the owner's maintenance actions and the "send a reference" upload, over HTTP.
// Nothing here reaches another website: the only upload is a tiny PNG made in memory.

const SETUP_KEY = 'test-setup-key-abcdefghijklmnopqrstuvwxyz';
const PASSWORD = 'correct horse battery staple';
let db: Db;
let app: FastifyInstance;
let rt: Runtime;
interface Session { cookie: string; csrf: string }
const as = (s: Session) => ({ cookie: s.cookie, 'x-csrf-token': s.csrf });
const cookieOf = (setCookie: unknown) => String(Array.isArray(setCookie) ? setCookie[0] : setCookie).split(';')[0]!;
let owner: Session;

before(async () => {
  db = await freshDb();
  const dir = await mkdtemp(path.join(tmpdir(), 'dil-ops-'));
  const config = loadConfig({
    ...process.env, DATABASE_URL: TEST_DB_URL, DIL_STORAGE_DIR: dir, DIL_PUBLIC_URL: 'https://adl.test',
    DIL_BOOTSTRAP_ADMIN_KEY: SETUP_KEY, DIL_PUBLIC_READ: 'true', DIL_SIGNUP: 'invite', DIL_MAIL_DRIVER: 'memory',
  });
  const storage = createStorage(config.storage);
  rt = { config, db, storage, ctx: (actor: Actor = SYSTEM) => ({ db, storage, config, actor }), close: async () => {} };
  app = await buildServer(rt, { loginRateLimit: 1000 });
});
after(async () => { await app.close(); await db.end(); });

test('first-owner setup works once, only with the setup key', async () => {
  const s0 = await app.inject({ method: 'GET', url: '/api/v1/auth/setup' });
  assert.deepEqual(s0.json(), { needed: true, key_configured: true });
  const body = { email: 'owner@adl.test', name: 'Owner', password: PASSWORD };
  const wrong = await app.inject({ method: 'POST', url: '/api/v1/auth/setup', payload: { ...body, key: 'not-the-key' } });
  assert.equal(wrong.statusCode, 403);
  const weak = await app.inject({ method: 'POST', url: '/api/v1/auth/setup', payload: { ...body, key: SETUP_KEY, password: 'short' } });
  assert.equal(weak.statusCode, 400);
  const ok = await app.inject({ method: 'POST', url: '/api/v1/auth/setup', payload: { ...body, key: SETUP_KEY } });
  assert.equal(ok.statusCode, 201, ok.body);
  const again = await app.inject({ method: 'POST', url: '/api/v1/auth/setup', payload: { ...body, email: 'second@adl.test', key: SETUP_KEY } });
  assert.equal(again.statusCode, 409);
  assert.equal((await app.inject({ method: 'GET', url: '/api/v1/auth/setup' })).json().needed, false);
  const login = await app.inject({ method: 'POST', url: '/api/v1/auth/login', payload: { email: 'owner@adl.test', password: PASSWORD } });
  assert.equal(login.statusCode, 200, login.body);
  owner = { cookie: cookieOf(login.headers['set-cookie']), csrf: login.json().csrf_token };
  const me = await app.inject({ method: 'GET', url: '/api/v1/auth/me', headers: as(owner) });
  assert.equal((me.json().user ?? me.json()).owner, true, me.body);
  const audit = await db.query(`SELECT 1 FROM audit_log WHERE action='owner.setup'`);
  assert.equal(audit.rowCount, 1);
});

test('maintenance actions are owner-only, need a typed confirmation and are audited', async () => {
  const anon = await app.inject({ method: 'GET', url: '/api/v1/owner/ops' });
  assert.equal(anon.statusCode, 403);
  const st = await app.inject({ method: 'GET', url: '/api/v1/owner/ops', headers: as(owner) });
  assert.equal(st.statusCode, 200, st.body);
  const d = st.json();
  assert.deepEqual(d.actions.map((a: any) => a.name), ['migrate', 'seed', 'release-stuck-jobs', 'add-showcase-references', 'copy-hyperui-pilot', 'copy-uiverse-pilot', 'add-gallery-picks', 'restore-archived-components']);
  assert.equal(d.migrations.pending.length, 0);
  assert.equal(d.library.worlds, 0);
  assert.equal(typeof d.settings.inline_worker, 'boolean');
  assert.ok(!JSON.stringify(d).includes(SETUP_KEY), 'no secret values in the status');

  const noConfirm = await app.inject({ method: 'POST', url: '/api/v1/owner/ops/seed', headers: as(owner), payload: {} });
  assert.equal(noConfirm.statusCode, 400);
  const wrongConfirm = await app.inject({ method: 'POST', url: '/api/v1/owner/ops/seed', headers: as(owner), payload: { confirm: 'migrate' } });
  assert.equal(wrongConfirm.statusCode, 400);
  const extra = await app.inject({ method: 'POST', url: '/api/v1/owner/ops/seed', headers: as(owner), payload: { confirm: 'seed', script: 'rm -rf /' } });
  assert.equal(extra.statusCode, 400, 'no other fields are accepted');
  const unknown = await app.inject({ method: 'POST', url: '/api/v1/owner/ops/shell', headers: as(owner), payload: { confirm: 'shell' } });
  assert.equal(unknown.statusCode, 404);
  const noCsrf = await app.inject({ method: 'POST', url: '/api/v1/owner/ops/seed', headers: { cookie: owner.cookie }, payload: { confirm: 'seed' } });
  assert.equal(noCsrf.statusCode, 403);

  const seed = await app.inject({ method: 'POST', url: '/api/v1/owner/ops/seed', headers: as(owner), payload: { confirm: 'seed' } });
  assert.equal(seed.statusCode, 200, seed.body);
  assert.equal(seed.json().worlds, 16);
  const seed2 = await app.inject({ method: 'POST', url: '/api/v1/owner/ops/seed', headers: as(owner), payload: { confirm: 'seed' } });
  assert.equal(seed2.json().worlds, 0, 'a second run adds nothing');
  assert.equal((await app.inject({ method: 'GET', url: '/api/v1/worlds' })).json().items.length, 16);

  const mig = await app.inject({ method: 'POST', url: '/api/v1/owner/ops/migrate', headers: as(owner), payload: { confirm: 'migrate' } });
  assert.equal(mig.statusCode, 200, mig.body);
  assert.deepEqual(mig.json().applied, []);

  await db.query(`INSERT INTO jobs (type, payload, status, locked_at, locked_by) VALUES ('noop', '{}', 'running', now() - interval '1 hour', 'gone')`);
  const rel = await app.inject({ method: 'POST', url: '/api/v1/owner/ops/release-stuck-jobs', headers: as(owner), payload: { confirm: 'release-stuck-jobs' } });
  assert.equal(rel.json().released, 1);

  const audit = (await db.query(`SELECT action, detail FROM audit_log WHERE action LIKE 'owner.op.%' ORDER BY id`)).rows;
  assert.deepEqual(audit.map((a) => a.action), ['owner.op.seed', 'owner.op.seed', 'owner.op.migrate', 'owner.op.release-stuck-jobs']);
  assert.equal(audit[0].detail.ok, true);
});

test('retiring the component gallery archives only the library\'s components, and the owner can restore them', async () => {
  // Migration 006 already ran on this empty database, so run its data steps again over components made here.
  const sql = await import('node:fs/promises').then((f) => f.readFile(new URL('../../packages/core/src/db/migrations/006_archive_components.sql', import.meta.url), 'utf8'));
  const dataSteps = sql.replace(/^--.*$/gm, '').split(/;\s*\n/).map((x) => x.trim()).filter((x) => x && !/^CREATE TABLE/i.test(x));
  await db.query(`INSERT INTO workspaces (id, name, slug) VALUES ('WSP-T9', 'Customer', 'customer-t9') ON CONFLICT DO NOTHING`);
  const mk = async (name: string, status: string, ws: string) => (await db.query(
    `INSERT INTO components (name, category, status, reconstruction_status, workspace_id) VALUES ($1, 'hero', $2, 'human_authored', $3) RETURNING id`, [name, status, ws])).rows[0].id as string;
  const approved = await mk('Library hero', 'approved', 'WSP-0001');
  const pending = await mk('Library draft', 'pending_review', 'WSP-0001');
  const customer = await mk('Customer hero', 'approved', 'WSP-T9');
  for (const step of dataSteps) await db.query(step);
  const status = async (id: string) => (await db.query('SELECT status FROM components WHERE id=$1', [id])).rows[0].status;
  assert.equal(await status(approved), 'archived');
  assert.equal(await status(pending), 'archived');
  assert.equal(await status(customer), 'approved', 'a customer workspace keeps its components');
  const ev = await db.query(`SELECT from_status FROM review_events WHERE target_id=$1 AND to_status='archived'`, [pending]);
  assert.equal(ev.rows[0]?.from_status, 'pending_review');
  const pub = await app.inject({ method: 'GET', url: `/api/v1/components/${approved}` });
  assert.equal(pub.statusCode, 404, 'an archived component is no longer served to the public');

  const run = await app.inject({ method: 'POST', url: '/api/v1/owner/ops/restore-archived-components', headers: as(owner), payload: { confirm: 'restore-archived-components' } });
  assert.equal(run.statusCode, 200, run.body);
  assert.equal(run.json().restored, 2);
  assert.equal(await status(approved), 'approved');
  assert.equal(await status(pending), 'pending_review');
  const again = await app.inject({ method: 'POST', url: '/api/v1/owner/ops/restore-archived-components', headers: as(owner), payload: { confirm: 'restore-archived-components' } });
  assert.equal(again.json().restored, 0);
});

test('a sent screenshot keeps its source address and the sender’s note for the reviewer', async () => {
  const bad = await app.inject({
    method: 'POST', url: '/api/v1/imports/url', headers: as(owner),
    payload: { url: 'https://example.invalid/', options: { source_url: 'javascript:alert(1)' } },
  });
  assert.equal(bad.statusCode, 400);

  const boundary = '----dilops';
  const options = JSON.stringify({ note: 'Nice pricing table', source_url: 'https://pricing.example.test/plans', title: 'pricing.example.test: plans.png' });
  const payload = Buffer.concat([
    Buffer.from(`--${boundary}\r\nContent-Disposition: form-data; name="options"\r\n\r\n${options}\r\n`),
    Buffer.from(`--${boundary}\r\nContent-Disposition: form-data; name="file"; filename="plans.png"\r\nContent-Type: image/png\r\n\r\n`),
    TINY_PNG, Buffer.from(`\r\n--${boundary}--\r\n`),
  ]);
  const up = await app.inject({ method: 'POST', url: '/api/v1/imports/files', headers: { ...as(owner), 'content-type': `multipart/form-data; boundary=${boundary}` }, payload });
  assert.equal(up.statusCode, 202, up.body);
  const worker = new Worker(rt.ctx(), { log: () => {} });
  await worker.drain();
  await worker.stop();
  const imp = await getImport(rt.ctx(), up.json().id);
  assert.equal(imp.status, 'completed', JSON.stringify(imp.error));
  const ref = (await db.query('SELECT url FROM "references" WHERE id=$1', [imp.reference_id])).rows[0];
  assert.equal(ref.url, 'https://pricing.example.test/plans');
  const prov = (await db.query(`SELECT source_url FROM provenance_records WHERE owner_type='reference' AND owner_id=$1`, [imp.reference_id])).rows[0];
  assert.equal(prov.source_url, 'https://pricing.example.test/plans');
  const hist = await app.inject({ method: 'GET', url: `/api/v1/reviews/${imp.reference_id}/history`, headers: as(owner) });
  assert.ok(hist.json().items.some((e: any) => e.note === 'Note from the sender: Nice pricing table'), hist.body);
});
