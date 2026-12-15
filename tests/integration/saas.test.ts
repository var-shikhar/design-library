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
import { seedTaxonomy } from '#core/seed.ts';
import { outbox } from '#core/mail.ts';
import { forgetPlan } from '#core/services/workspaces.ts';
import { buildServer } from '../../apps/api/src/server.ts';

// Workspaces, accounts, plans and the owner panel, over HTTP. Mail is kept in memory, so no message
// leaves the test, and nothing here reaches another website.

const OWNER_KEY = 'test-bootstrap-owner-key-0123456789';
const PASSWORD = 'correct horse battery staple';
let db: Db;
let app: FastifyInstance;

interface Session { cookie: string; csrf: string }
const bearer = (key: string) => ({ authorization: `Bearer ${key}` });
const as = (s: Session) => ({ cookie: s.cookie, 'x-csrf-token': s.csrf });
const cookieOf = (setCookie: unknown) => String(Array.isArray(setCookie) ? setCookie[0] : setCookie).split(';')[0]!;

/** The token in the newest mail to `to` whose link contains `marker`. */
function tokenFrom(to: string, marker: string): string {
  const mail = [...outbox].reverse().find((m) => m.to === to && m.text.includes(marker));
  assert.ok(mail, `a mail to ${to} with ${marker}`);
  const m = mail.text.match(new RegExp(`${marker.replace(/[?/]/g, '\\$&')}([A-Za-z0-9_-]+)`));
  assert.ok(m, 'the mail carries a link');
  return m[1]!;
}

async function signIn(email: string, password = PASSWORD): Promise<Session> {
  const r = await app.inject({ method: 'POST', url: '/api/v1/auth/login', payload: { email, password } });
  assert.equal(r.statusCode, 200, r.body);
  return { cookie: cookieOf(r.headers['set-cookie']), csrf: r.json().csrf_token };
}

async function signUp(email: string, name: string, workspace: string): Promise<Session> {
  const r = await app.inject({ method: 'POST', url: '/api/v1/auth/signup', payload: { email, name, password: PASSWORD, workspace_name: workspace } });
  assert.equal(r.statusCode, 202, r.body);
  const v = await app.inject({ method: 'POST', url: '/api/v1/auth/verify', payload: { token: tokenFrom(email, '/verify?token=') } });
  assert.equal(v.statusCode, 200, v.body);
  return signIn(email);
}

const reference = (title: string) => ({ title, summary: 'A test reference', rights: { permission_status: 'owned' } });

before(async () => {
  db = await freshDb();
  const dir = await mkdtemp(path.join(tmpdir(), 'dil-saas-'));
  const config = loadConfig({
    ...process.env, DATABASE_URL: TEST_DB_URL, DIL_STORAGE_DIR: dir, DIL_PUBLIC_URL: 'https://adl.test',
    DIL_BOOTSTRAP_ADMIN_KEY: OWNER_KEY, DIL_PUBLIC_READ: 'true', DIL_SIGNUP: 'open', DIL_MAIL_DRIVER: 'memory',
  });
  const storage = createStorage(config.storage);
  const rt: Runtime = { config, db, storage, ctx: (actor: Actor = SYSTEM) => ({ db, storage, config, actor }), close: async () => {} };
  await seedTaxonomy(rt.ctx());
  forgetPlan();
  app = await buildServer(rt, { loginRateLimit: 1000 });
});
after(async () => { await app.close(); await db.end(); });

let ana: Session;
let ben: Session;
let anaRef = '';
let anaWs = '';
let benWs = '';

test('plans and the sign-up setting are public, with no prices while billing is off', async () => {
  const cfg = await app.inject({ method: 'GET', url: '/api/v1/auth/config' });
  assert.equal(cfg.json().signup, 'open');
  const plans = await app.inject({ method: 'GET', url: '/api/v1/plans' });
  assert.equal(plans.statusCode, 200);
  const ids = plans.json().plans.map((p: any) => p.id);
  assert.deepEqual(ids, ['free', 'team']);
  assert.equal(plans.json().billing.enabled, false);
  assert.ok(!/price/i.test(plans.body), 'no prices are shown');
});

test('sign-up checks the address before anything can be changed, and never says whether an address exists', async () => {
  const first = await app.inject({ method: 'POST', url: '/api/v1/auth/signup', payload: { email: 'Ana@Example.test', name: 'Ana', password: PASSWORD, workspace_name: 'Ana Studio' } });
  assert.equal(first.statusCode, 202, first.body);
  const again = await app.inject({ method: 'POST', url: '/api/v1/auth/signup', payload: { email: 'ana@example.test', name: 'Ana', password: PASSWORD } });
  assert.equal(again.statusCode, 202);
  assert.deepEqual(again.json(), first.json(), 'the same answer for a new and a known address');
  assert.ok(outbox.some((m) => m.to === 'ana@example.test' && /already has one/.test(m.text)), 'the owner of the address is told');
  const weak = await app.inject({ method: 'POST', url: '/api/v1/auth/signup', payload: { email: 'x@example.test', password: 'short' } });
  assert.equal(weak.statusCode, 400);

  // Signed in but not yet checked: reading works, changing does not.
  ana = await signIn('ana@example.test');
  const me = (await app.inject({ method: 'GET', url: '/api/v1/auth/me', headers: as(ana) })).json();
  assert.equal(me.email_verified, false);
  assert.equal(me.workspace.name, 'Ana Studio');
  assert.equal(me.workspace.plan, 'free');
  assert.equal(me.role, 'admin');
  anaWs = me.workspace.id;
  const blocked = await app.inject({ method: 'POST', url: '/api/v1/references', headers: as(ana), payload: reference('Too early') });
  assert.equal(blocked.statusCode, 403);
  assert.equal(blocked.json().error.details.reason, 'email_unverified');

  const bad = await app.inject({ method: 'POST', url: '/api/v1/auth/verify', payload: { token: 'not-a-real-token-at-all' } });
  assert.equal(bad.statusCode, 400);
  const t = tokenFrom('ana@example.test', '/verify?token=');
  assert.equal((await app.inject({ method: 'POST', url: '/api/v1/auth/verify', payload: { token: t } })).statusCode, 200);
  assert.equal((await app.inject({ method: 'POST', url: '/api/v1/auth/verify', payload: { token: t } })).statusCode, 400, 'a link works once');

  const made = await app.inject({ method: 'POST', url: '/api/v1/references', headers: as(ana), payload: reference('Ana private reference') });
  assert.equal(made.statusCode, 201, made.body);
  anaRef = made.json().id;
  const row = (await db.query('SELECT workspace_id FROM "references" WHERE id=$1', [anaRef])).rows[0];
  assert.equal(row.workspace_id, anaWs);
});

test('a workspace sees its own items and the approved library, and nothing of another workspace', async () => {
  ben = await signUp('ben@example.test', 'Ben', 'Ben Works');
  benWs = (await app.inject({ method: 'GET', url: '/api/v1/auth/me', headers: as(ben) })).json().workspace.id;
  assert.notEqual(benWs, anaWs);

  assert.equal((await app.inject({ method: 'GET', url: `/api/v1/references/${anaRef}`, headers: as(ana) })).statusCode, 200);
  assert.equal((await app.inject({ method: 'GET', url: `/api/v1/references/${anaRef}`, headers: as(ben) })).statusCode, 404);
  assert.equal((await app.inject({ method: 'GET', url: `/api/v1/references/${anaRef}` })).statusCode, 404);
  // Ben is an admin of his own workspace, but can't review Ana's items.
  assert.equal((await app.inject({ method: 'POST', url: `/api/v1/reviews/${anaRef}/approve`, headers: as(ben), payload: {} })).statusCode, 404);

  // Approving keeps it private to Ana's workspace.
  const ok = await app.inject({ method: 'POST', url: `/api/v1/reviews/${anaRef}/approve`, headers: as(ana), payload: {} });
  assert.equal(ok.statusCode, 200, ok.body);
  assert.equal((await app.inject({ method: 'GET', url: `/api/v1/references/${anaRef}`, headers: as(ben) })).statusCode, 404);
  assert.equal((await app.inject({ method: 'GET', url: `/api/v1/references/${anaRef}` })).statusCode, 404);
  const benSearch = await app.inject({ method: 'GET', url: '/api/v1/references?q=Ana%20private', headers: as(ben) });
  assert.ok(!benSearch.body.includes(anaRef));
  const anaSearch = await app.inject({ method: 'GET', url: '/api/v1/references?q=Ana%20private', headers: as(ana) });
  assert.ok(anaSearch.body.includes(anaRef));
  assert.ok(!(await app.inject({ method: 'GET', url: '/api/v1/reviews', headers: as(ben) })).body.includes(anaRef));

  // The shared library's approved items are open to everyone.
  const lib = await app.inject({ method: 'POST', url: '/api/v1/references', headers: bearer(OWNER_KEY), payload: reference('Library shared reference') });
  assert.equal(lib.statusCode, 201, lib.body);
  assert.equal((await app.inject({ method: 'GET', url: `/api/v1/references/${lib.json().id}`, headers: as(ben) })).statusCode, 404, 'not until it is approved');
  await app.inject({ method: 'POST', url: `/api/v1/reviews/${lib.json().id}/approve`, headers: bearer(OWNER_KEY), payload: {} });
  assert.equal((await app.inject({ method: 'GET', url: `/api/v1/references/${lib.json().id}`, headers: as(ben) })).statusCode, 200);
  assert.equal((await app.inject({ method: 'GET', url: `/api/v1/references/${lib.json().id}` })).statusCode, 200);
  // Only the library's curators change the shared vocabulary.
  const world = await app.inject({ method: 'PUT', url: '/api/v1/worlds/ben-world', headers: as(ben), payload: { name: 'Ben world', description: 'x' } });
  assert.equal(world.statusCode, 403);
});

test('invites add people to a workspace; links work once and only for the invited address', async () => {
  const inv = await app.inject({ method: 'POST', url: '/api/v1/admin/invites', headers: as(ana), payload: { email: 'cara@example.test', role: 'curator' } });
  assert.equal(inv.statusCode, 201, inv.body);
  assert.match(inv.json().link, /^https:\/\/adl\.test\/invite\//);
  const t = tokenFrom('cara@example.test', '/invite/');
  const info = await app.inject({ method: 'GET', url: `/api/v1/auth/invites/${t}` });
  assert.equal(info.json().workspace, 'Ana Studio');
  assert.equal(info.json().has_account, false);
  assert.equal((await app.inject({ method: 'POST', url: `/api/v1/auth/invites/${t}/accept`, payload: {} })).statusCode, 400, 'a new person sets a password');
  const acc = await app.inject({ method: 'POST', url: `/api/v1/auth/invites/${t}/accept`, payload: { name: 'Cara', password: PASSWORD } });
  assert.equal(acc.statusCode, 200, acc.body);
  const cara = { cookie: cookieOf(acc.headers['set-cookie']), csrf: acc.json().csrf_token };
  const me = (await app.inject({ method: 'GET', url: '/api/v1/auth/me', headers: as(cara) })).json();
  assert.equal(me.workspace.id, anaWs);
  assert.equal(me.role, 'curator');
  assert.equal(me.email_verified, true, 'the invite link proves the address');
  assert.equal((await app.inject({ method: 'GET', url: `/api/v1/references/${anaRef}`, headers: as(cara) })).statusCode, 200);
  assert.notEqual((await app.inject({ method: 'POST', url: `/api/v1/auth/invites/${t}/accept`, payload: { password: PASSWORD } })).statusCode, 200);
  assert.equal((await app.inject({ method: 'POST', url: '/api/v1/admin/invites', headers: as(cara), payload: { email: 'x@example.test' } })).statusCode, 403, 'only admins invite');
  assert.equal((await app.inject({ method: 'POST', url: '/api/v1/admin/users', headers: as(ana), payload: { email: 'direct@example.test', password: PASSWORD } })).statusCode, 403, 'workspaces add people by invite');
  assert.equal((await app.inject({ method: 'GET', url: '/api/v1/admin/jobs', headers: as(ana) })).statusCode, 403, 'the shared queue is not for workspace admins');
  assert.equal((await app.inject({ method: 'GET', url: '/api/v1/admin/jobs', headers: bearer(OWNER_KEY) })).statusCode, 200);

  // Someone with an account must be signed in as that account to accept.
  await app.inject({ method: 'POST', url: '/api/v1/admin/invites', headers: as(ana), payload: { email: 'ben@example.test', role: 'reader' } });
  const bt = tokenFrom('ben@example.test', '/invite/');
  assert.equal((await app.inject({ method: 'POST', url: `/api/v1/auth/invites/${bt}/accept`, payload: {} })).statusCode, 401);
  assert.equal((await app.inject({ method: 'POST', url: `/api/v1/auth/invites/${bt}/accept`, headers: as(cara), payload: {} })).statusCode, 401);
  assert.equal((await app.inject({ method: 'POST', url: `/api/v1/auth/invites/${bt}/accept`, headers: as(ben), payload: {} })).statusCode, 200);
  const list = (await app.inject({ method: 'GET', url: '/api/v1/workspaces', headers: as(ben) })).json().items;
  assert.deepEqual(list.map((w: any) => w.id).sort(), [anaWs, benWs].sort());
  // Ben moves to Ana's workspace as a reader: he sees the approved reference there, and can't change it.
  const sw = await app.inject({ method: 'POST', url: '/api/v1/auth/workspace', headers: as(ben), payload: { workspace_id: anaWs } });
  assert.equal(sw.statusCode, 200, sw.body);
  assert.equal((await app.inject({ method: 'GET', url: `/api/v1/references/${anaRef}`, headers: as(ben) })).statusCode, 200);
  assert.equal((await app.inject({ method: 'POST', url: '/api/v1/references', headers: as(ben), payload: reference('Not allowed') })).statusCode, 403);
  assert.equal((await app.inject({ method: 'POST', url: '/api/v1/auth/workspace', headers: as(ben), payload: { workspace_id: 'WSP-9999' } })).statusCode, 404);
  await app.inject({ method: 'POST', url: '/api/v1/auth/workspace', headers: as(ben), payload: { workspace_id: benWs } });

  // Ana removes Cara; Cara's next request no longer reaches the workspace's private items.
  const members = (await app.inject({ method: 'GET', url: '/api/v1/admin/users', headers: as(ana) })).json().items;
  const caraId = members.find((m: any) => m.email === 'cara@example.test').id;
  assert.equal((await app.inject({ method: 'DELETE', url: `/api/v1/admin/members/${caraId}`, headers: as(ana) })).statusCode, 200);
  const anaOnly = await app.inject({ method: 'POST', url: '/api/v1/references', headers: as(ana), payload: reference('After Cara left') });
  assert.equal((await app.inject({ method: 'GET', url: `/api/v1/references/${anaOnly.json().id}`, headers: as(cara) })).statusCode, 404);
});

test('a password reset says nothing about unknown addresses, works once and ends old sessions', async () => {
  const before = outbox.length;
  const unknown = await app.inject({ method: 'POST', url: '/api/v1/auth/reset/request', payload: { email: 'nobody@example.test' } });
  const known = await app.inject({ method: 'POST', url: '/api/v1/auth/reset/request', payload: { email: 'ben@example.test' } });
  assert.equal(unknown.statusCode, 202);
  assert.deepEqual(unknown.json(), known.json());
  assert.equal(outbox.length, before + 1, 'only the known address gets mail');
  const t = tokenFrom('ben@example.test', '/reset?token=');
  const NEW = 'a different long passphrase';
  assert.equal((await app.inject({ method: 'POST', url: '/api/v1/auth/reset', payload: { token: t, password: NEW } })).statusCode, 200);
  assert.equal((await app.inject({ method: 'POST', url: '/api/v1/auth/reset', payload: { token: t, password: NEW } })).statusCode, 400);
  assert.equal((await app.inject({ method: 'GET', url: '/api/v1/auth/me', headers: as(ben) })).statusCode, 401, 'the old session ended');
  assert.equal((await app.inject({ method: 'POST', url: '/api/v1/auth/login', payload: { email: 'ben@example.test', password: PASSWORD } })).statusCode, 401);
  ben = await signIn('ben@example.test', NEW);
});

test('plan limits apply to keys and daily requests; the owner can change a plan', async () => {
  const k1 = await app.inject({ method: 'POST', url: '/api/v1/admin/api-keys', headers: as(ana), payload: { name: 'agent one', role: 'agent' } });
  assert.equal(k1.statusCode, 201, k1.body);
  assert.equal((await app.inject({ method: 'POST', url: '/api/v1/admin/api-keys', headers: as(ana), payload: { name: 'agent two' } })).statusCode, 201);
  const k3 = await app.inject({ method: 'POST', url: '/api/v1/admin/api-keys', headers: as(ana), payload: { name: 'agent three' } });
  assert.equal(k3.statusCode, 403);
  assert.equal(k3.json().error.code, 'plan_limit');
  assert.equal(k3.json().error.details.allowed, 2);

  // An agent key belongs to Ana's workspace: it sees her reference.
  const key = k1.json().key;
  assert.equal((await app.inject({ method: 'GET', url: `/api/v1/references/${anaRef}`, headers: bearer(key) })).statusCode, 200);
  const usage = (await app.inject({ method: 'GET', url: '/api/v1/workspace/usage', headers: bearer(key) })).json();
  assert.equal(usage.plan.id, 'free');
  assert.equal(usage.usage.api_keys.used, 2);

  // A workspace at its daily limit is refused until the plan changes.
  const day = new Date().toISOString().slice(0, 10);
  await db.query(`INSERT INTO usage_daily (workspace_id, day, api_requests) VALUES ($1,$2,2000)
    ON CONFLICT (workspace_id, day) DO UPDATE SET api_requests=2000`, [anaWs, day]);
  forgetPlan(anaWs);
  const over = await app.inject({ method: 'GET', url: '/api/v1/search?q=reference', headers: bearer(key) });
  assert.equal(over.statusCode, 429);
  assert.equal(over.json().error.code, 'plan_limit');
  assert.equal((await app.inject({ method: 'GET', url: '/api/v1/search?q=reference' })).statusCode, 200, 'anonymous library reads are not metered');
  assert.equal((await app.inject({ method: 'GET', url: '/api/v1/search?q=reference', headers: as(ana) })).statusCode, 200, 'people in the portal are not metered');
  const up = await app.inject({ method: 'PATCH', url: `/api/v1/owner/workspaces/${anaWs}`, headers: bearer(OWNER_KEY), payload: { plan: 'team' } });
  assert.equal(up.statusCode, 200, up.body);
  assert.equal((await app.inject({ method: 'GET', url: '/api/v1/search?q=reference', headers: bearer(key) })).statusCode, 200);
  assert.equal((await app.inject({ method: 'POST', url: '/api/v1/admin/api-keys', headers: as(ana), payload: { name: 'agent three' } })).statusCode, 201);
});

test('only the owner opens the owner panel; suspending a workspace makes it read-only', async () => {
  assert.equal((await app.inject({ method: 'GET', url: '/api/v1/owner/stats', headers: as(ana) })).statusCode, 403);
  const stats = await app.inject({ method: 'GET', url: '/api/v1/owner/stats', headers: bearer(OWNER_KEY) });
  assert.equal(stats.statusCode, 200, stats.body);
  assert.equal(stats.json().mail, 'memory');
  const list = (await app.inject({ method: 'GET', url: '/api/v1/owner/workspaces', headers: bearer(OWNER_KEY) })).json().items;
  assert.ok(list.some((w: any) => w.id === anaWs) && list.some((w: any) => w.id === benWs) && list.some((w: any) => w.id === 'WSP-0001'));
  const users = (await app.inject({ method: 'GET', url: '/api/v1/owner/users', headers: bearer(OWNER_KEY) })).json().items;
  assert.ok(users.every((u: any) => u.password_hash === undefined));

  assert.notEqual((await app.inject({ method: 'PATCH', url: '/api/v1/owner/workspaces/WSP-0001', headers: bearer(OWNER_KEY), payload: { suspended: true } })).statusCode, 200, 'the library stays open');
  assert.equal((await app.inject({ method: 'PATCH', url: `/api/v1/owner/workspaces/${benWs}`, headers: bearer(OWNER_KEY), payload: { suspended: true } })).statusCode, 200);
  const blocked = await app.inject({ method: 'POST', url: '/api/v1/references', headers: as(ben), payload: reference('While suspended') });
  assert.equal(blocked.statusCode, 403);
  assert.equal((await app.inject({ method: 'GET', url: '/api/v1/auth/me', headers: as(ben) })).json().workspace.suspended, true);
  await app.inject({ method: 'PATCH', url: `/api/v1/owner/workspaces/${benWs}`, headers: bearer(OWNER_KEY), payload: { suspended: false } });
  assert.equal((await app.inject({ method: 'POST', url: '/api/v1/references', headers: as(ben), payload: reference('After suspension') })).statusCode, 201);

  const audit = (await app.inject({ method: 'GET', url: '/api/v1/owner/audit', headers: bearer(OWNER_KEY) })).json().items;
  assert.ok(audit.some((a: any) => a.action === 'invite.accepted'));
  // A workspace admin's audit log holds only that workspace's events.
  const anaAudit = (await app.inject({ method: 'GET', url: '/api/v1/admin/audit?limit=200', headers: as(ana) })).json().items;
  assert.ok(anaAudit.length > 0);
  assert.ok(anaAudit.every((a: any) => a.workspace_id === anaWs));
});

test('sign-up is off unless the setting opens it', async () => {
  const { signup } = await import('#core/services/accounts.ts');
  const storage = createStorage(loadConfig({ ...process.env, DIL_STORAGE_DIR: tmpdir() }).storage);
  for (const mode of ['invite', 'closed'] as const) {
    const config = { ...loadConfig({ ...process.env, DATABASE_URL: TEST_DB_URL, DIL_MAIL_DRIVER: 'memory' }), signup: mode };
    await assert.rejects(signup({ db, storage, config, actor: SYSTEM }, { email: `off-${mode}@example.test`, password: PASSWORD }), (e: any) => e.status === 403);
  }
});
