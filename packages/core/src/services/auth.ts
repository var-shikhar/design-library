import { randomBytes, scrypt as scryptCb, timingSafeEqual, createHash } from 'node:crypto';
import { promisify } from 'node:util';
import { z } from 'zod';
import type { Ctx, Actor, Role } from '../context.ts';
import { audit, requireRole, ANONYMOUS } from '../context.ts';
import { one, many } from '../db/index.ts';
import { DilError, notFound, badRequest, conflict } from '../errors.ts';

/**
 * Sign-in for people (email and password, cookie sessions with a CSRF token) and API keys for agents
 * and scripts. Only hashes are stored: scrypt for passwords, SHA-256 for session tokens and keys, so
 * a copy of the database gives no live access.
 */

const scrypt = promisify(scryptCb) as (pw: string, salt: Buffer, len: number, opts: { N: number; r: number; p: number; maxmem: number }) => Promise<Buffer>;
const SCRYPT = { N: 1 << 15, r: 8, p: 1, len: 64 };
export const SESSION_TTL_MS = 7 * 24 * 3600_000;
export const SESSION_IDLE_MS = 24 * 3600_000;
export const MAX_FAILED_LOGINS = 5;
export const LOCK_MS = 15 * 60_000;

export const sha256hex = (s: string) => createHash('sha256').update(s).digest('hex');
const token = (bytes = 32) => randomBytes(bytes).toString('base64url');

export async function hashPassword(password: string): Promise<string> {
  const salt = randomBytes(16);
  const key = await scrypt(password.normalize('NFKC'), salt, SCRYPT.len, { N: SCRYPT.N, r: SCRYPT.r, p: SCRYPT.p, maxmem: 128 * SCRYPT.N * SCRYPT.r * 2 });
  return `scrypt$${SCRYPT.N}$${SCRYPT.r}$${SCRYPT.p}$${salt.toString('base64url')}$${key.toString('base64url')}`;
}

export async function verifyPassword(password: string, stored: string): Promise<boolean> {
  const [alg, n, r, p, salt, hash] = stored.split('$');
  if (alg !== 'scrypt' || !salt || !hash) return false;
  const expected = Buffer.from(hash, 'base64url');
  const N = Number(n), R = Number(r), P = Number(p);
  const got = await scrypt(password.normalize('NFKC'), Buffer.from(salt, 'base64url'), expected.length, { N, r: R, p: P, maxmem: 128 * N * R * 2 });
  return got.length === expected.length && timingSafeEqual(got, expected);
}

// A fixed hash to compare against when the email is unknown, so the reply takes the same time.
let decoy: Promise<string> | null = null;

export const passwordSchema = z.string().min(12, 'Use at least 12 characters').max(200)
  .refine((p) => new Set(p).size >= 5, 'Use a less repetitive password');
const email = z.string().trim().toLowerCase().email().max(254);

// ---------------------------------------------------------------- users

export const userInput = z.object({
  email,
  name: z.string().trim().max(120).default(''),
  password: passwordSchema,
  role: z.enum(['reader', 'curator', 'admin']).default('reader'),
}).strict();

const publicUser = (u: any) => ({ id: u.id, email: u.email, name: u.name, role: u.role, disabled: u.disabled, last_login_at: u.last_login_at, created_at: u.created_at });

/** Creates a portal user. Admins only, except through the command line's first-admin setup. */
export async function createUser(ctx: Ctx, raw: unknown) {
  requireRole(ctx.actor, 'admin');
  const v = userInput.parse(raw);
  if (await one(ctx.db, 'SELECT 1 FROM users WHERE lower(email)=$1', [v.email])) throw conflict('A user with this email already exists');
  const u = await one(ctx.db, 'INSERT INTO users (email, name, password_hash, role) VALUES ($1,$2,$3,$4) RETURNING *', [v.email, v.name, await hashPassword(v.password), v.role]);
  await audit(ctx.db, ctx.actor, 'user.created', 'user', u.id, { email: v.email, role: v.role });
  return publicUser(u);
}

export async function listUsers(ctx: Ctx) {
  requireRole(ctx.actor, 'admin');
  return (await many(ctx.db, 'SELECT * FROM users ORDER BY created_at')).map(publicUser);
}

export const userPatch = z.object({
  name: z.string().trim().max(120).optional(),
  role: z.enum(['reader', 'curator', 'admin']).optional(),
  disabled: z.boolean().optional(),
  password: passwordSchema.optional(),
}).strict();

/** Changes a user's role, name, password or access. Disabling or a new password ends their sessions. */
export async function updateUser(ctx: Ctx, id: string, raw: unknown) {
  const v = userPatch.parse(raw);
  const self = ctx.actor.kind === 'user' && ctx.actor.id === id;
  // People may change their own name and password; everything else is for admins.
  if (!(self && v.role === undefined && v.disabled === undefined)) requireRole(ctx.actor, 'admin');
  const u = await one(ctx.db, 'SELECT * FROM users WHERE id=$1', [id]);
  if (!u) throw notFound('User', id);
  if ((v.role && v.role !== 'admin' && u.role === 'admin') || (v.disabled && u.role === 'admin')) {
    const admins = (await one(ctx.db, `SELECT count(*)::int AS n FROM users WHERE role='admin' AND NOT disabled`))!.n;
    if (admins <= 1) throw conflict('This is the last active admin; add another admin first');
  }
  const sets: string[] = [];
  const vals: unknown[] = [id];
  const set = (col: string, val: unknown) => { vals.push(val); sets.push(`${col}=$${vals.length}`); };
  if (v.name !== undefined) set('name', v.name);
  if (v.role !== undefined) set('role', v.role);
  if (v.disabled !== undefined) set('disabled', v.disabled);
  if (v.password !== undefined) { set('password_hash', await hashPassword(v.password)); set('failed_logins', 0); set('locked_until', null); }
  if (!sets.length) throw badRequest('Nothing to change');
  const after = await one(ctx.db, `UPDATE users SET ${sets.join(', ')}, updated_at=now() WHERE id=$1 RETURNING *`, vals);
  if (v.disabled || v.password !== undefined || v.role !== undefined) await ctx.db.query('DELETE FROM sessions WHERE user_id=$1', [id]);
  await audit(ctx.db, ctx.actor, 'user.updated', 'user', id, { changed: Object.keys(v).map((k) => (k === 'password' ? 'password' : k)) });
  return publicUser(after);
}

// ---------------------------------------------------------------- sessions

export const loginInput = z.object({ email, password: z.string().min(1).max(200) }).strict();

/**
 * Checks an email and password and opens a session. Wrong passwords count toward a short lock, and
 * every failure gives the same message, so the reply never says whether an email is registered.
 */
export async function login(ctx: Ctx, raw: unknown, meta: { userAgent?: string; ip?: string } = {}) {
  const v = loginInput.parse(raw);
  const fail = () => new DilError('unauthorized', 'The email or password is not right, or the account is locked for a few minutes', 401);
  const u = await one(ctx.db, 'SELECT * FROM users WHERE lower(email)=$1', [v.email]);
  if (!u) {
    decoy ??= hashPassword('decoy-password-never-used');
    await verifyPassword(v.password, await decoy);
    throw fail();
  }
  if (u.disabled || (u.locked_until && new Date(u.locked_until).getTime() > Date.now())) {
    await audit(ctx.db, ANONYMOUS, 'auth.login_refused', 'user', u.id, { reason: u.disabled ? 'disabled' : 'locked', ip: meta.ip ?? null });
    throw fail();
  }
  if (!(await verifyPassword(v.password, u.password_hash))) {
    const n = u.failed_logins + 1;
    await ctx.db.query(`UPDATE users SET failed_logins=$2, locked_until=$3 WHERE id=$1`,
      [u.id, n >= MAX_FAILED_LOGINS ? 0 : n, n >= MAX_FAILED_LOGINS ? new Date(Date.now() + LOCK_MS) : null]);
    await audit(ctx.db, ANONYMOUS, 'auth.login_failed', 'user', u.id, { attempts: n, locked: n >= MAX_FAILED_LOGINS, ip: meta.ip ?? null });
    throw fail();
  }
  const sessionToken = token();
  const csrf = token(24);
  await ctx.db.query(`UPDATE users SET failed_logins=0, locked_until=NULL, last_login_at=now() WHERE id=$1`, [u.id]);
  await ctx.db.query(`INSERT INTO sessions (token_hash, user_id, csrf_token, user_agent, expires_at) VALUES ($1,$2,$3,$4,$5)`,
    [sha256hex(sessionToken), u.id, csrf, (meta.userAgent ?? '').slice(0, 300), new Date(Date.now() + SESSION_TTL_MS)]);
  await ctx.db.query('DELETE FROM sessions WHERE expires_at < now()');
  await audit(ctx.db, { id: u.id, kind: 'user', role: u.role }, 'auth.login', 'user', u.id, { ip: meta.ip ?? null });
  return { token: sessionToken, csrf, expires_in: SESSION_TTL_MS / 1000, user: publicUser(u) };
}

/** The person behind a session cookie, or null when it is unknown, expired or idle too long. */
export async function sessionActor(ctx: Ctx, sessionToken: string): Promise<{ actor: Actor; csrf: string } | null> {
  if (!sessionToken || sessionToken.length > 200) return null;
  const s = await one(ctx.db,
    `SELECT s.token_hash, s.csrf_token, s.last_seen_at, s.expires_at, u.id, u.role, u.name, u.disabled
       FROM sessions s JOIN users u ON u.id = s.user_id WHERE s.token_hash=$1`, [sha256hex(sessionToken)]);
  if (!s || s.disabled) return null;
  const now = Date.now();
  if (new Date(s.expires_at).getTime() < now || new Date(s.last_seen_at).getTime() + SESSION_IDLE_MS < now) {
    await ctx.db.query('DELETE FROM sessions WHERE token_hash=$1', [s.token_hash]);
    return null;
  }
  if (now - new Date(s.last_seen_at).getTime() > 60_000) await ctx.db.query('UPDATE sessions SET last_seen_at=now() WHERE token_hash=$1', [s.token_hash]);
  return { actor: { id: s.id, kind: 'user', role: s.role as Role, name: s.name }, csrf: s.csrf_token };
}

export async function logout(ctx: Ctx, sessionToken: string) {
  await ctx.db.query('DELETE FROM sessions WHERE token_hash=$1', [sha256hex(sessionToken)]);
  if (ctx.actor.kind === 'user') await audit(ctx.db, ctx.actor, 'auth.logout', 'user', ctx.actor.id, {});
}

export async function me(ctx: Ctx) {
  if (ctx.actor.kind !== 'user') return { id: ctx.actor.id, kind: ctx.actor.kind, role: ctx.actor.role, name: ctx.actor.name ?? null };
  const u = await one(ctx.db, 'SELECT * FROM users WHERE id=$1', [ctx.actor.id]);
  return { ...publicUser(u), kind: 'user' };
}

// ---------------------------------------------------------------- API keys

export const apiKeyInput = z.object({
  name: z.string().trim().min(1).max(120),
  role: z.enum(['reader', 'agent', 'curator', 'admin']).default('agent'),
}).strict();

/** Makes an API key. The full key is shown once, in this answer, and only its hash is kept. */
export async function createApiKey(ctx: Ctx, raw: unknown) {
  requireRole(ctx.actor, 'admin');
  const v = apiKeyInput.parse(raw);
  const prefix = randomBytes(4).toString('hex');
  const secret = `adl_${prefix}_${token(30)}`;
  const row = await one(ctx.db, 'INSERT INTO api_keys (name, role, prefix, hash) VALUES ($1,$2,$3,$4) RETURNING id, name, role, prefix, created_at',
    [v.name, v.role, prefix, sha256hex(secret)]);
  await audit(ctx.db, ctx.actor, 'api_key.created', 'api_key', row.id, { name: v.name, role: v.role, prefix });
  return { ...row, key: secret, note: 'Copy this key now. It is not shown again.' };
}

export async function listApiKeys(ctx: Ctx) {
  requireRole(ctx.actor, 'admin');
  return many(ctx.db, 'SELECT id, name, role, prefix, revoked, created_at, last_used_at FROM api_keys ORDER BY created_at');
}

export async function revokeApiKey(ctx: Ctx, id: string) {
  requireRole(ctx.actor, 'admin');
  if (!/^[0-9a-f-]{36}$/i.test(id)) throw notFound('API key', id);
  const r = await one(ctx.db, 'UPDATE api_keys SET revoked=true WHERE id=$1 RETURNING id, prefix', [id]);
  if (!r) throw notFound('API key', id);
  await audit(ctx.db, ctx.actor, 'api_key.revoked', 'api_key', id, { prefix: r.prefix });
  return { id, revoked: true };
}

/** The caller behind an API key, or null. The bootstrap key from the environment counts as an admin. */
export async function apiKeyActor(ctx: Ctx, key: string): Promise<Actor | null> {
  if (!key || key.length > 200) return null;
  const boot = ctx.config.bootstrapAdminKey;
  if (boot && key.length === boot.length && timingSafeEqual(Buffer.from(key), Buffer.from(boot))) {
    return { id: 'bootstrap', kind: 'api_key', role: 'admin', name: 'Bootstrap admin key' };
  }
  if (!/^adl_[0-9a-f]{8}_[A-Za-z0-9_-]{20,}$/.test(key)) return null;
  const k = await one(ctx.db, 'SELECT id, name, role, prefix, revoked, last_used_at FROM api_keys WHERE hash=$1', [sha256hex(key)]);
  if (!k || k.revoked) return null;
  if (!k.last_used_at || Date.now() - new Date(k.last_used_at).getTime() > 60_000) await ctx.db.query('UPDATE api_keys SET last_used_at=now() WHERE id=$1', [k.id]);
  return { id: `key:${k.prefix}`, kind: 'api_key', role: k.role as Role, name: k.name };
}

// ---------------------------------------------------------------- audit trail

export const auditQuery = z.object({
  action: z.string().max(80).optional(),
  target_id: z.string().max(80).optional(),
  actor: z.string().max(80).optional(),
  limit: z.coerce.number().int().min(1).max(200).default(50),
  before: z.coerce.number().int().optional(),
}).strict();

export async function listAudit(ctx: Ctx, raw: unknown = {}) {
  requireRole(ctx.actor, 'admin');
  const f = auditQuery.parse(raw);
  return many(ctx.db,
    `SELECT * FROM audit_log WHERE ($1::text IS NULL OR action LIKE $1 || '%') AND ($2::text IS NULL OR target_id=$2)
       AND ($3::text IS NULL OR actor=$3) AND ($4::bigint IS NULL OR id < $4) ORDER BY id DESC LIMIT $5`,
    [f.action ?? null, f.target_id ?? null, f.actor ?? null, f.before ?? null, f.limit]);
}
