import { randomBytes, scrypt as scryptCb, timingSafeEqual, createHash } from 'node:crypto';
import { promisify } from 'node:util';
import { z } from 'zod';
import type { Ctx, Actor, Role } from '../context.ts';
import { audit, requireRole, ANONYMOUS, LIBRARY, actorWorkspace } from '../context.ts';
import { checkLimit } from './workspaces.ts';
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
export const token = (bytes = 32) => randomBytes(bytes).toString('base64url');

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
export const email = z.string().trim().toLowerCase().email().max(254);

// ---------------------------------------------------------------- users

export const userInput = z.object({
  email,
  name: z.string().trim().max(120).default(''),
  password: passwordSchema,
  role: z.enum(['reader', 'curator', 'admin']).default('reader'),
}).strict();

export const publicUser = (u: any) => ({ id: u.id, email: u.email, name: u.name, role: u.role, disabled: u.disabled, last_login_at: u.last_login_at, created_at: u.created_at });

/** The workspace an admin manages: their own. A system actor without one manages the library. */
const managed = (ctx: Ctx) => actorWorkspace(ctx.actor) ?? LIBRARY;

/** Adds a membership, and keeps users.role in step for the library, where older readers look. */
export async function setMembership(q: Ctx['db'] | any, workspaceId: string, userId: string, role: string) {
  await q.query(`INSERT INTO memberships (workspace_id, user_id, role) VALUES ($1,$2,$3)
                 ON CONFLICT (workspace_id, user_id) DO UPDATE SET role=EXCLUDED.role`, [workspaceId, userId, role]);
  if (workspaceId === LIBRARY) await q.query('UPDATE users SET role=$2, updated_at=now() WHERE id=$1', [userId, role]);
}

/**
 * Creates a person and adds them to the admin's workspace. An admin vouches for the address, so it
 * counts as checked. To add someone who should choose their own password, send an invite instead.
 */
export async function createUser(ctx: Ctx, raw: unknown) {
  requireRole(ctx.actor, 'admin');
  const v = userInput.parse(raw);
  const ws = managed(ctx);
  // An account made here counts as checked, so only the owner and the library's admins may make one.
  // Every other workspace adds people by invite, where the link proves the address.
  if (!ctx.actor.owner && ws !== LIBRARY) throw new DilError('forbidden', 'Add people to this workspace with an invite', 403);
  await checkLimit(ctx, ws, 'members');
  if (await one(ctx.db, 'SELECT 1 FROM users WHERE lower(email)=$1', [v.email])) throw conflict('A user with this email already exists; send them an invite instead');
  const u = await one(ctx.db, `INSERT INTO users (email, name, password_hash, role, email_verified_at) VALUES ($1,$2,$3,$4,now()) RETURNING *`,
    [v.email, v.name, await hashPassword(v.password), ws === LIBRARY ? v.role : 'reader']);
  await setMembership(ctx.db, ws, u.id, v.role);
  await audit(ctx.db, ctx.actor, 'user.created', 'user', u.id, { email: v.email, role: v.role });
  return publicUser({ ...u, role: v.role });
}

/** The members of the admin's workspace, with their role there. */
export async function listUsers(ctx: Ctx) {
  requireRole(ctx.actor, 'admin');
  return (await many(ctx.db, `SELECT u.*, m.role AS role FROM memberships m JOIN users u ON u.id=m.user_id WHERE m.workspace_id=$1 ORDER BY u.created_at`,
    [managed(ctx)])).map(publicUser);
}

export const userPatch = z.object({
  name: z.string().trim().max(120).optional(),
  role: z.enum(['reader', 'curator', 'admin']).optional(),
  disabled: z.boolean().optional(),
  password: passwordSchema.optional(),
}).strict();

/**
 * Changes a member's role, name, password or access. People may change their own name and password.
 * An admin changes roles in their own workspace; disabling an account or setting someone's password
 * reaches every workspace, so it needs the service owner or a person who belongs to no other workspace.
 */
export async function updateUser(ctx: Ctx, id: string, raw: unknown) {
  const v = userPatch.parse(raw);
  const self = ctx.actor.kind === 'user' && ctx.actor.id === id;
  if (!(self && v.role === undefined && v.disabled === undefined)) requireRole(ctx.actor, 'admin');
  const ws = managed(ctx);
  const u = await one(ctx.db, `SELECT u.*, m.role AS ws_role FROM users u LEFT JOIN memberships m ON m.user_id=u.id AND m.workspace_id=$2 WHERE u.id=$1`, [id, ws]);
  if (!u || (!self && !u.ws_role && !ctx.actor.owner)) throw notFound('User', id);
  if (!self && (v.disabled !== undefined || v.password !== undefined) && !ctx.actor.owner) {
    const others = (await one(ctx.db, 'SELECT count(*)::int AS n FROM memberships WHERE user_id=$1 AND workspace_id<>$2', [id, ws]))!.n;
    if (others > 0) throw new DilError('forbidden', 'This person also belongs to other workspaces; remove them from this one, or ask the service owner', 403);
  }
  if (u.ws_role === 'admin' && ((v.role && v.role !== 'admin') || v.disabled)) {
    const admins = (await one(ctx.db, `SELECT count(*)::int AS n FROM memberships m JOIN users x ON x.id=m.user_id
      WHERE m.workspace_id=$1 AND m.role='admin' AND NOT x.disabled`, [ws]))!.n;
    if (admins <= 1) throw conflict('This is the last active admin; add another admin first');
  }
  if (v.role !== undefined && !u.ws_role) throw notFound('User', id);
  const sets: string[] = [];
  const vals: unknown[] = [id];
  const set = (col: string, val: unknown) => { vals.push(val); sets.push(`${col}=$${vals.length}`); };
  if (v.name !== undefined) set('name', v.name);
  if (v.disabled !== undefined) set('disabled', v.disabled);
  if (v.password !== undefined) { set('password_hash', await hashPassword(v.password)); set('failed_logins', 0); set('locked_until', null); }
  if (!sets.length && v.role === undefined) throw badRequest('Nothing to change');
  if (sets.length) await ctx.db.query(`UPDATE users SET ${sets.join(', ')}, updated_at=now() WHERE id=$1`, vals);
  if (v.role !== undefined) await setMembership(ctx.db, ws, id, v.role);
  if (v.disabled || v.password !== undefined || v.role !== undefined) await ctx.db.query('DELETE FROM sessions WHERE user_id=$1', [id]);
  await audit(ctx.db, ctx.actor, 'user.updated', 'user', id, { changed: Object.keys(v).map((k) => (k === 'password' ? 'password' : k)) });
  const after = await one(ctx.db, `SELECT u.*, coalesce(m.role, u.role) AS role FROM users u LEFT JOIN memberships m ON m.user_id=u.id AND m.workspace_id=$2 WHERE u.id=$1`, [id, ws]);
  return publicUser(after);
}

/** Takes a person out of the admin's workspace. Their account and other workspaces stay. */
export async function removeMember(ctx: Ctx, id: string) {
  requireRole(ctx.actor, 'admin');
  const ws = managed(ctx);
  const m = await one(ctx.db, 'SELECT role FROM memberships WHERE workspace_id=$1 AND user_id=$2', [ws, id]);
  if (!m) throw notFound('Member', id);
  if (m.role === 'admin') {
    const admins = (await one(ctx.db, `SELECT count(*)::int AS n FROM memberships WHERE workspace_id=$1 AND role='admin'`, [ws]))!.n;
    if (admins <= 1) throw conflict('This is the last admin; add another admin first');
  }
  await ctx.db.query('DELETE FROM memberships WHERE workspace_id=$1 AND user_id=$2', [ws, id]);
  await ctx.db.query('DELETE FROM sessions WHERE user_id=$1 AND workspace_id=$2', [id, ws]);
  await audit(ctx.db, ctx.actor, 'member.removed', 'user', id, {});
  return { id, removed: true };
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
  const s = await openSession(ctx, u.id, meta.userAgent);
  await audit(ctx.db, { id: u.id, kind: 'user', role: u.role, workspace: s.workspace ?? undefined }, 'auth.login', 'user', u.id, { ip: meta.ip ?? null });
  return { token: s.token, csrf: s.csrf, expires_in: SESSION_TTL_MS / 1000, user: publicUser(u) };
}

/** The workspace a person lands in: the one asked for if they belong to it, else the library, else their oldest. */
export async function homeWorkspace(ctx: Ctx, userId: string, wanted?: string | null): Promise<string | null> {
  const m = await one(ctx.db, `SELECT workspace_id FROM memberships WHERE user_id=$1
     ORDER BY (workspace_id = $2) DESC, (workspace_id = $3) DESC, created_at LIMIT 1`, [userId, wanted ?? '', LIBRARY]);
  return m?.workspace_id ?? null;
}

/** Opens a session in the person's home workspace. Used by sign-in, sign-up and accepting an invite. */
export async function openSession(ctx: Ctx, userId: string, userAgent?: string, wanted?: string | null) {
  const sessionToken = token();
  const csrf = token(24);
  const workspace = await homeWorkspace(ctx, userId, wanted);
  await ctx.db.query(`INSERT INTO sessions (token_hash, user_id, csrf_token, user_agent, expires_at, workspace_id) VALUES ($1,$2,$3,$4,$5,$6)`,
    [sha256hex(sessionToken), userId, csrf, (userAgent ?? '').slice(0, 300), new Date(Date.now() + SESSION_TTL_MS), workspace]);
  await ctx.db.query('DELETE FROM sessions WHERE expires_at < now()');
  return { token: sessionToken, csrf, workspace };
}

/** Moves a session to another workspace the person belongs to. */
export async function switchWorkspace(ctx: Ctx, sessionToken: string, workspaceId: string) {
  if (ctx.actor.kind !== 'user') throw new DilError('forbidden', 'Only a signed-in person can switch workspaces', 403);
  const m = await one(ctx.db, 'SELECT role FROM memberships WHERE workspace_id=$1 AND user_id=$2', [workspaceId, ctx.actor.id]);
  if (!m) throw notFound('Workspace', workspaceId);
  await ctx.db.query('UPDATE sessions SET workspace_id=$2 WHERE token_hash=$1', [sha256hex(sessionToken), workspaceId]);
  return { workspace_id: workspaceId, role: m.role };
}

/** The person behind a session cookie, or null when it is unknown, expired or idle too long. */
export async function sessionActor(ctx: Ctx, sessionToken: string): Promise<{ actor: Actor; csrf: string } | null> {
  if (!sessionToken || sessionToken.length > 200) return null;
  const s = await one(ctx.db,
    `SELECT s.token_hash, s.csrf_token, s.last_seen_at, s.expires_at, s.workspace_id, u.id, u.name, u.disabled, u.is_owner, u.email_verified_at,
            m.role AS ws_role, w.suspended
       FROM sessions s JOIN users u ON u.id = s.user_id
       LEFT JOIN memberships m ON m.user_id = u.id AND m.workspace_id = s.workspace_id
       LEFT JOIN workspaces w ON w.id = s.workspace_id
      WHERE s.token_hash=$1`, [sha256hex(sessionToken)]);
  if (!s || s.disabled) return null;
  const now = Date.now();
  if (new Date(s.expires_at).getTime() < now || new Date(s.last_seen_at).getTime() + SESSION_IDLE_MS < now) {
    await ctx.db.query('DELETE FROM sessions WHERE token_hash=$1', [s.token_hash]);
    return null;
  }
  if (now - new Date(s.last_seen_at).getTime() > 60_000) await ctx.db.query('UPDATE sessions SET last_seen_at=now() WHERE token_hash=$1', [s.token_hash]);
  // A person whose membership was removed keeps reading the library and nothing else.
  // A suspended workspace can still be read, but nothing in it can be changed.
  const role: Role = !s.ws_role ? 'reader' : s.suspended ? 'reader' : s.ws_role;
  const actor: Actor = {
    id: s.id, kind: 'user', role, name: s.name, workspace: s.ws_role ? s.workspace_id : LIBRARY,
    owner: !!s.is_owner, verified: !!s.email_verified_at,
  };
  return { actor, csrf: s.csrf_token };
}

export async function logout(ctx: Ctx, sessionToken: string) {
  await ctx.db.query('DELETE FROM sessions WHERE token_hash=$1', [sha256hex(sessionToken)]);
  if (ctx.actor.kind === 'user') await audit(ctx.db, ctx.actor, 'auth.logout', 'user', ctx.actor.id, {});
}

export async function me(ctx: Ctx) {
  const ws = actorWorkspace(ctx.actor) ?? LIBRARY;
  const workspace = await one(ctx.db, 'SELECT id, name, slug, plan, is_library, suspended FROM workspaces WHERE id=$1', [ws]);
  if (ctx.actor.kind !== 'user') {
    return { id: ctx.actor.id, kind: ctx.actor.kind, role: ctx.actor.role, name: ctx.actor.name ?? null, owner: !!ctx.actor.owner, workspace, workspaces: [] };
  }
  const u = await one(ctx.db, 'SELECT * FROM users WHERE id=$1', [ctx.actor.id]);
  const workspaces = await many(ctx.db, `SELECT w.id, w.name, w.slug, w.plan, w.is_library, m.role FROM memberships m JOIN workspaces w ON w.id=m.workspace_id
     WHERE m.user_id=$1 ORDER BY w.is_library DESC, w.created_at`, [ctx.actor.id]);
  return {
    ...publicUser(u), role: ctx.actor.role, kind: 'user', owner: !!u.is_owner, email_verified: !!u.email_verified_at,
    workspace, workspaces,
  };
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
  const ws = managed(ctx);
  await checkLimit(ctx, ws, 'api_keys');
  const prefix = randomBytes(4).toString('hex');
  const secret = `adl_${prefix}_${token(30)}`;
  const row = await one(ctx.db, 'INSERT INTO api_keys (name, role, prefix, hash, workspace_id) VALUES ($1,$2,$3,$4,$5) RETURNING id, name, role, prefix, created_at',
    [v.name, v.role, prefix, sha256hex(secret), ws]);
  await audit(ctx.db, ctx.actor, 'api_key.created', 'api_key', row.id, { name: v.name, role: v.role, prefix });
  return { ...row, key: secret, note: 'Copy this key now. It is not shown again.' };
}

export async function listApiKeys(ctx: Ctx) {
  requireRole(ctx.actor, 'admin');
  return many(ctx.db, 'SELECT id, name, role, prefix, revoked, created_at, last_used_at FROM api_keys WHERE workspace_id=$1 ORDER BY created_at', [managed(ctx)]);
}

export async function revokeApiKey(ctx: Ctx, id: string) {
  requireRole(ctx.actor, 'admin');
  if (!/^[0-9a-f-]{36}$/i.test(id)) throw notFound('API key', id);
  const r = await one(ctx.db, 'UPDATE api_keys SET revoked=true WHERE id=$1 AND workspace_id=$2 RETURNING id, prefix', [id, managed(ctx)]);
  if (!r) throw notFound('API key', id);
  await audit(ctx.db, ctx.actor, 'api_key.revoked', 'api_key', id, { prefix: r.prefix });
  return { id, revoked: true };
}

/** The caller behind an API key, or null. The bootstrap key from the environment counts as an admin. */
export async function apiKeyActor(ctx: Ctx, key: string): Promise<Actor | null> {
  if (!key || key.length > 200) return null;
  const boot = ctx.config.bootstrapAdminKey;
  if (boot && key.length === boot.length && timingSafeEqual(Buffer.from(key), Buffer.from(boot))) {
    return { id: 'bootstrap', kind: 'api_key', role: 'admin', name: 'Bootstrap admin key', workspace: LIBRARY, owner: true };
  }
  if (!/^adl_[0-9a-f]{8}_[A-Za-z0-9_-]{20,}$/.test(key)) return null;
  const k = await one(ctx.db, `SELECT k.id, k.name, k.role, k.prefix, k.revoked, k.last_used_at, k.workspace_id, w.suspended
     FROM api_keys k JOIN workspaces w ON w.id = k.workspace_id WHERE k.hash=$1`, [sha256hex(key)]);
  if (!k || k.revoked) return null;
  if (!k.last_used_at || Date.now() - new Date(k.last_used_at).getTime() > 60_000) await ctx.db.query('UPDATE api_keys SET last_used_at=now() WHERE id=$1', [k.id]);
  return { id: `key:${k.prefix}`, kind: 'api_key', role: k.suspended ? 'reader' : k.role as Role, name: k.name, workspace: k.workspace_id };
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
       AND ($3::text IS NULL OR actor=$3) AND ($4::bigint IS NULL OR id < $4)
       AND (workspace_id = $6 OR ($6 = '${LIBRARY}' AND workspace_id IS NULL)) ORDER BY id DESC LIMIT $5`,
    [f.action ?? null, f.target_id ?? null, f.actor ?? null, f.before ?? null, f.limit, managed(ctx)]);
}
