import { z } from 'zod';
import type { Ctx } from '../context.ts';
import { audit, requireRole, actorWorkspace, LIBRARY, ANONYMOUS } from '../context.ts';
import { one, many, tx } from '../db/index.ts';
import { DilError, badRequest, conflict, notFound } from '../errors.ts';
import { sendMail } from '../mail.ts';
import { email, hashPassword, openSession, passwordSchema, publicUser, setMembership, sha256hex, token } from './auth.ts';
import { checkLimit, insertWorkspace } from './workspaces.ts';

/**
 * Self-service accounts: sign-up, checking an email address, password resets and invites.
 * Links carry a random token; only its SHA-256 is stored, and each link works once.
 * Replies never say whether an address is registered.
 */

const VERIFY_TTL_MS = 48 * 3600_000;
const RESET_TTL_MS = 3600_000;
const INVITE_TTL_MS = 7 * 24 * 3600_000;

const link = (ctx: Ctx, path: string) => `${ctx.config.publicBaseUrl}${path}`;

async function mailOut(ctx: Ctx, to: string, subject: string, text: string) {
  try {
    await sendMail(ctx.config.mail, { to, subject, text });
  } catch (e) {
    // The account change stands; the person can ask for the link again.
    await audit(ctx.db, ANONYMOUS, 'mail.failed', 'email', null, { subject, error: (e as Error).message });
  }
}

async function issueToken(ctx: Ctx, userId: string, purpose: 'verify' | 'reset', ttl: number) {
  const t = token();
  await ctx.db.query('UPDATE email_tokens SET used_at=now() WHERE user_id=$1 AND purpose=$2 AND used_at IS NULL', [userId, purpose]);
  await ctx.db.query('INSERT INTO email_tokens (token_hash, user_id, purpose, expires_at) VALUES ($1,$2,$3,$4)',
    [sha256hex(t), userId, purpose, new Date(Date.now() + ttl)]);
  return t;
}

async function takeToken(ctx: Ctx, raw: string, purpose: 'verify' | 'reset') {
  if (!raw || raw.length > 200) throw badRequest('This link is not valid or has expired');
  const row = await one(ctx.db, `UPDATE email_tokens SET used_at=now() WHERE token_hash=$1 AND purpose=$2 AND used_at IS NULL AND expires_at > now()
    RETURNING user_id`, [sha256hex(raw), purpose]);
  if (!row) throw badRequest('This link is not valid or has expired');
  return row.user_id as string;
}

async function sendVerification(ctx: Ctx, user: { id: string; email: string }) {
  const t = await issueToken(ctx, user.id, 'verify', VERIFY_TTL_MS);
  await mailOut(ctx, user.email, 'Check your email address for the Design Library',
    `Open this link to check your email address:\n\n${link(ctx, `/verify?token=${t}`)}\n\nThe link works once and for 48 hours. If you did not sign up, you can ignore this email.`);
}

// ---------------------------------------------------------------- sign-up

export const signupInput = z.object({
  email,
  name: z.string().trim().max(120).default(''),
  password: passwordSchema,
  workspace_name: z.string().trim().min(2).max(80).optional(),
}).strict();

/**
 * Opens an account and its own workspace on the free plan. The answer is the same whether or not
 * the address was new; the person signs in after following the link in their email.
 */
export async function signup(ctx: Ctx, raw: unknown) {
  if (ctx.config.signup !== 'open') throw new DilError('forbidden', 'Sign-up is by invitation only', 403, { signup: ctx.config.signup });
  const v = signupInput.parse(raw);
  const done = { check_email: true, message: 'If this address can be used, we sent it a link. Open it to finish signing up.' };
  const existing = await one(ctx.db, 'SELECT id, email FROM users WHERE lower(email)=$1', [v.email]);
  if (existing) {
    await mailOut(ctx, existing.email, 'Someone tried to sign up with your email',
      `Someone tried to open a Design Library account with this address, which already has one.\n\nIf it was you, sign in or reset your password at ${link(ctx, '/reset')}.\nIf not, you can ignore this email.`);
    return done;
  }
  const user = await tx(ctx.db, async (c) => {
    const u = await one(c, `INSERT INTO users (email, name, password_hash, role) VALUES ($1,$2,$3,'reader') RETURNING id, email, name`,
      [v.email, v.name, await hashPassword(v.password)]);
    const label = v.workspace_name ?? `${v.name || v.email.split('@')[0]}'s workspace`;
    const w = await insertWorkspace(c, label.slice(0, 80), u.id);
    await audit(c, { id: u.id, kind: 'user', role: 'admin', workspace: w.id }, 'auth.signup', 'user', u.id, { workspace: w.id });
    return u;
  });
  await sendVerification(ctx, user);
  return done;
}

export async function verifyEmail(ctx: Ctx, raw: unknown) {
  const v = z.object({ token: z.string().min(10).max(200) }).strict().parse(raw);
  const userId = await takeToken(ctx, v.token, 'verify');
  await ctx.db.query('UPDATE users SET email_verified_at=coalesce(email_verified_at, now()), updated_at=now() WHERE id=$1', [userId]);
  await audit(ctx.db, { id: userId, kind: 'user', role: 'reader' }, 'auth.email_verified', 'user', userId, {});
  return { verified: true };
}

/** Sends the signed-in person a new checking link, at most once a minute. */
export async function resendVerification(ctx: Ctx) {
  if (ctx.actor.kind !== 'user') throw new DilError('forbidden', 'Sign in first', 403);
  const u = await one(ctx.db, 'SELECT id, email, email_verified_at FROM users WHERE id=$1', [ctx.actor.id]);
  if (!u || u.email_verified_at) return { sent: false, verified: true };
  const recent = await one(ctx.db, `SELECT 1 FROM email_tokens WHERE user_id=$1 AND purpose='verify' AND created_at > now() - interval '1 minute'`, [u.id]);
  if (recent) throw new DilError('rate_limited', 'A link was sent less than a minute ago', 429);
  await sendVerification(ctx, u);
  return { sent: true };
}

// ---------------------------------------------------------------- password reset

export async function requestPasswordReset(ctx: Ctx, raw: unknown) {
  const v = z.object({ email }).strict().parse(raw);
  const u = await one(ctx.db, 'SELECT id, email, disabled FROM users WHERE lower(email)=$1', [v.email]);
  if (u && !u.disabled) {
    const recent = await one(ctx.db, `SELECT 1 FROM email_tokens WHERE user_id=$1 AND purpose='reset' AND created_at > now() - interval '1 minute'`, [u.id]);
    if (!recent) {
      const t = await issueToken(ctx, u.id, 'reset', RESET_TTL_MS);
      await mailOut(ctx, u.email, 'Reset your Design Library password',
        `Open this link to choose a new password:\n\n${link(ctx, `/reset?token=${t}`)}\n\nThe link works once and for one hour. If you did not ask for this, you can ignore this email.`);
    }
  }
  return { sent: true, message: 'If this address has an account, we sent it a link.' };
}

/** Sets a new password from a reset link. The link proves the address, and every session ends. */
export async function resetPassword(ctx: Ctx, raw: unknown) {
  const v = z.object({ token: z.string().min(10).max(200), password: passwordSchema }).strict().parse(raw);
  const userId = await takeToken(ctx, v.token, 'reset');
  await ctx.db.query(`UPDATE users SET password_hash=$2, failed_logins=0, locked_until=NULL, email_verified_at=coalesce(email_verified_at, now()), updated_at=now()
    WHERE id=$1`, [userId, await hashPassword(v.password)]);
  await ctx.db.query('DELETE FROM sessions WHERE user_id=$1', [userId]);
  await audit(ctx.db, { id: userId, kind: 'user', role: 'reader' }, 'auth.password_reset', 'user', userId, {});
  return { reset: true };
}

// ---------------------------------------------------------------- invites

export const inviteInput = z.object({ email, role: z.enum(['reader', 'curator', 'admin']).default('reader') }).strict();

/** Invites a person to the admin's workspace. The link is mailed and also returned, to pass on by hand. */
export async function createInvite(ctx: Ctx, raw: unknown) {
  requireRole(ctx.actor, 'admin');
  if (ctx.config.signup === 'closed') throw new DilError('forbidden', 'Invites are switched off; an admin adds people directly', 403);
  const v = inviteInput.parse(raw);
  const ws = actorWorkspace(ctx.actor) ?? LIBRARY;
  if (await one(ctx.db, `SELECT 1 FROM memberships m JOIN users u ON u.id=m.user_id WHERE m.workspace_id=$1 AND lower(u.email)=$2`, [ws, v.email])) {
    throw conflict('This person is already a member');
  }
  await ctx.db.query(`UPDATE invites SET revoked=true WHERE workspace_id=$1 AND lower(email)=$2 AND accepted_at IS NULL AND NOT revoked`, [ws, v.email]);
  await checkLimit(ctx, ws, 'members');
  const t = token();
  const row = await one(ctx.db, `INSERT INTO invites (workspace_id, email, role, token_hash, invited_by, expires_at) VALUES ($1,$2,$3,$4,$5,$6)
    RETURNING id, email, role, expires_at, created_at`, [ws, v.email, v.role, sha256hex(t), ctx.actor.id, new Date(Date.now() + INVITE_TTL_MS)]);
  const w = await one(ctx.db, 'SELECT name FROM workspaces WHERE id=$1', [ws]);
  const url = link(ctx, `/invite/${t}`);
  await mailOut(ctx, v.email, `You are invited to ${w.name} on the Design Library`,
    `${ctx.actor.name || 'A member'} invited you to join "${w.name}" as ${v.role}.\n\nOpen this link to accept:\n\n${url}\n\nThe link works once and for 7 days.`);
  await audit(ctx.db, ctx.actor, 'invite.created', 'invite', row.id, { email: v.email, role: v.role });
  return { ...row, link: url, note: 'We emailed this link. You can also pass it on yourself; it works once.' };
}

export async function listInvites(ctx: Ctx) {
  requireRole(ctx.actor, 'admin');
  return many(ctx.db, `SELECT id, email, role, expires_at, accepted_at, revoked, created_at,
      CASE WHEN accepted_at IS NOT NULL THEN 'accepted' WHEN revoked THEN 'revoked' WHEN expires_at < now() THEN 'expired' ELSE 'open' END AS state
    FROM invites WHERE workspace_id=$1 ORDER BY created_at DESC LIMIT 100`, [actorWorkspace(ctx.actor) ?? LIBRARY]);
}

export async function revokeInvite(ctx: Ctx, id: string) {
  requireRole(ctx.actor, 'admin');
  if (!/^[0-9a-f-]{36}$/i.test(id)) throw notFound('Invite', id);
  const r = await one(ctx.db, `UPDATE invites SET revoked=true WHERE id=$1 AND workspace_id=$2 AND accepted_at IS NULL RETURNING id`, [id, actorWorkspace(ctx.actor) ?? LIBRARY]);
  if (!r) throw notFound('Invite', id);
  await audit(ctx.db, ctx.actor, 'invite.revoked', 'invite', id, {});
  return { id, revoked: true };
}

async function openInvite(ctx: Ctx, t: string) {
  if (!t || t.length > 200) throw notFound('Invite', 'link');
  const inv = await one(ctx.db, `SELECT i.*, w.name AS workspace_name FROM invites i JOIN workspaces w ON w.id=i.workspace_id
    WHERE i.token_hash=$1 AND i.accepted_at IS NULL AND NOT i.revoked AND i.expires_at > now()`, [sha256hex(t)]);
  if (!inv) throw new DilError('not_found', 'This invite is not valid, was used already or has expired', 404);
  return inv;
}

/** What an invite link offers, so the page can ask for a password or just a click. */
export async function inviteInfo(ctx: Ctx, t: string) {
  const inv = await openInvite(ctx, t);
  const has = await one(ctx.db, 'SELECT 1 FROM users WHERE lower(email)=$1', [inv.email.toLowerCase()]);
  return { workspace: inv.workspace_name, email: inv.email, role: inv.role, has_account: !!has, expires_at: inv.expires_at };
}

export const acceptInput = z.object({ name: z.string().trim().max(120).default(''), password: passwordSchema.optional() }).strict();

/**
 * Accepts an invite. A new person sets a password here; the link proves their address. Someone who
 * already has an account must be signed in as that account, so a forwarded link can't join anyone else.
 */
export async function acceptInvite(ctx: Ctx, t: string, raw: unknown, meta: { userAgent?: string } = {}) {
  const inv = await openInvite(ctx, t);
  const v = acceptInput.parse(raw ?? {});
  const existing = await one(ctx.db, 'SELECT id, email, name, role, disabled, last_login_at, created_at FROM users WHERE lower(email)=$1', [inv.email.toLowerCase()]);
  let userId: string;
  if (existing) {
    if (ctx.actor.kind !== 'user' || ctx.actor.id !== existing.id) {
      throw new DilError('unauthorized', `Sign in as ${inv.email} first, then open the invite again`, 401);
    }
    userId = existing.id;
  } else {
    if (!v.password) throw badRequest('Choose a password to create your account');
    const u = await one(ctx.db, `INSERT INTO users (email, name, password_hash, role, email_verified_at) VALUES ($1,$2,$3,'reader',now()) RETURNING id`,
      [inv.email.toLowerCase(), v.name, await hashPassword(v.password)]);
    userId = u.id;
  }
  const taken = await one(ctx.db, 'UPDATE invites SET accepted_at=now() WHERE id=$1 AND accepted_at IS NULL RETURNING id', [inv.id]);
  if (!taken) throw conflict('This invite was just used');
  await setMembership(ctx.db, inv.workspace_id, userId, inv.role);
  await audit(ctx.db, { id: userId, kind: 'user', role: inv.role, workspace: inv.workspace_id }, 'invite.accepted', 'invite', inv.id, { email: inv.email });
  const after = await one(ctx.db, 'SELECT * FROM users WHERE id=$1', [userId]);
  if (existing) return { joined: inv.workspace_id, user: publicUser({ ...after, role: inv.role }) };
  const s = await openSession(ctx, userId, meta.userAgent, inv.workspace_id);
  return { joined: inv.workspace_id, user: publicUser({ ...after, role: inv.role }), session: s };
}
