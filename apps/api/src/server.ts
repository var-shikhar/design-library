import Fastify, { type FastifyInstance, type FastifyRequest } from 'fastify';
import multipart from '@fastify/multipart';
import { ZodError } from 'zod';
import type { Runtime } from '#core/bootstrap.ts';
import { ANONYMOUS, LIBRARY, requireLibraryCurator, requireRole, type Actor, type Ctx } from '#core/context.ts';
import { DilError, notFound } from '#core/errors.ts';
import { one } from '#core/db/index.ts';
import { RateLimiter } from '#core/security/net.ts';
import { UPLOAD_MAX_BYTES } from '#core/adapters/upload.ts';
import * as auth from '#core/services/auth.ts';
import * as retrieval from '#core/services/retrieval.ts';
import { isVisible } from '#core/services/retrieval.ts';
import * as sections from '#core/services/sections.ts';
import * as curation from '#core/services/curation.ts';
import * as imports from '#core/services/imports.ts';
import * as accounts from '#core/services/accounts.ts';
import * as owner from '#core/services/owner.ts';
import * as ops from '#core/services/ops.ts';
import { componentPreview, PREVIEW_CSP } from '#core/services/preview.ts';
import { runMigrations } from '#core/bootstrap.ts';
import { createWorkspace, renameWorkspace, workspaceUsage, meterRequest, flushUsage } from '#core/services/workspaces.ts';
import { publicPlans } from '#core/plans.ts';
import { listTerms, listWorlds, getWorld, upsertWorld, deleteWorld, upsertTerm, deleteTerm } from '#core/services/taxonomy.ts';
import { listKnowledge, upsertKnowledge } from '#core/services/knowledge.ts';
import { aiStatus, reanalyseReference } from '#core/services/analysis.ts';
import { queueStats } from '#core/queue/index.ts';
import fastifyStatic from '@fastify/static';
import { existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { readFile } from 'node:fs/promises';
import { StreamableHTTPServerTransport } from '@modelcontextprotocol/sdk/server/streamableHttp.js';
import { createMcpServer } from '../../mcp/src/tools.ts';
import { rebuildComponents } from '#core/services/components.ts';
import { loadRepository } from '#core/adapters/repository.ts';
import { listDiscover, addLinkOut, refreshLinkPreviews } from '#core/services/discover.ts';
import { premiumDryRun } from '#core/services/discoverQuality.ts';
import { PREMIUM_SITES } from '#core/recreate/premiumSites.ts';
import { PREMIUM_PATTERNS } from '#core/recreate/premiumPatterns.ts';
import { PREMIUM_DEMOS, PREMIUM_GUIDE, PREMIUM_LOOKS, premiumCredit, premiumCreditLine, premiumDemoUrl, premiumLookUrl, searchPremium } from '#core/recreate/premiumDemos.ts';
import { PREMIUM_STEPS, premiumFrames } from '#core/recreate/premiumSteps.ts';
import { premiumContext } from '#core/recreate/premiumContext.ts';
import { premiumTypeIndex, premiumTypesOf } from '#core/recreate/premiumTypes.ts';
import { premiumSectionIndex } from '#core/recreate/premiumSections.ts';
import { premiumCatalogueJson, premiumCatalogueMarkdown } from '#core/recreate/premiumCatalogue.ts';
import { premiumMotionIndex, premiumMotionOf } from '#core/recreate/premiumMotion.ts';
import { findPremiumSamples, premiumSampleById, premiumSamples, premiumSamplesDir, sampleDetail, sampleSummary, usePremiumSamplesDir } from '#core/recreate/premiumSamples.ts';
import { agentGuideMarkdown, llmsTxtShort } from '#core/recreate/premiumAgentGuide.ts';
import { premiumDesignSkillFile, premiumDesignSkillMarkdown } from '#core/recreate/premiumDesignSkill.ts';
import { premiumSectionGuideMarkdown } from '#core/recreate/premiumSection.ts';
import { findSiteField, SITE_FIELDS, siteChecklistJson, siteChecklistMarkdown } from '#core/recreate/premiumSiteChecklist.ts';
import { importCodepen } from '#core/services/recreated.ts';

/**
 * The REST API. Reads follow the same rules as the MCP tools: approved, unrestricted items only,
 * unless a curator asks. Writes need an API key or a signed-in session; a session's writes also need
 * its CSRF token. Media is served from storage only for images whose owner the caller may see.
 */

export const SESSION_COOKIE = 'adl_session';
const UNSAFE = new Set(['POST', 'PUT', 'PATCH', 'DELETE']);
const MEDIA_TYPES_SERVED = new Set(['image/png', 'image/jpeg', 'image/webp']);

declare module 'fastify' {
  interface FastifyRequest { actor: Actor; sessionToken?: string }
}

function cookies(req: FastifyRequest): Record<string, string> {
  const out: Record<string, string> = {};
  for (const part of (req.headers.cookie ?? '').split(';')) {
    const i = part.indexOf('=');
    if (i > 0) out[part.slice(0, i).trim()] = decodeURIComponent(part.slice(i + 1).trim());
  }
  return out;
}

function sessionCookie(value: string, maxAgeSec: number, secure: boolean) {
  return `${SESSION_COOKIE}=${encodeURIComponent(value)}; Path=/; HttpOnly; SameSite=Strict; Max-Age=${maxAgeSec}${secure ? '; Secure' : ''}`;
}

export interface ServerOptions {
  /** Requests per minute per caller for ordinary calls. */
  rateLimit?: number;
  /** Sign-in attempts per minute per address. */
  loginRateLimit?: number;
  logger?: boolean;
  /** Folder of the built portal; defaults to apps/web/dist. */
  webDist?: string;
  /** Folder of the sample sites (each <id>/sample.json); defaults to apps/web/public/samples. Tests pass a fixture. */
  samplesDir?: string;
}

export async function buildServer(rt: Runtime, opts: ServerOptions = {}): Promise<FastifyInstance> {
  // The site's own address comes from one place: DIL_PUBLIC_URL (config.publicBaseUrl). Every absolute link the API,
  // MCP, llms.txt and the agent guide write starts with it, so moving to a custom domain is one setting (docs/deploy.md).
  const siteOrigin = rt.config.publicBaseUrl;
  const app = Fastify({ logger: opts.logger ?? false, bodyLimit: 2_000_000, trustProxy: true });
  // The sample sites are read and checked once, here at start.
  usePremiumSamplesDir(opts.samplesDir);
  await app.register(multipart, { limits: { fileSize: UPLOAD_MAX_BYTES, files: 1, fields: 10 } });
  const perMinute = opts.rateLimit ?? 300;
  const limiter = new RateLimiter(perMinute, perMinute / 60);
  // The portal's own files (pages, pictures, scripts) have a larger allowance of their own: one look along the
  // Premium wall loads a few hundred small pictures, and must not use up what the same visitor has for the API.
  const fileLimiter = new RateLimiter(perMinute * 10, perMinute / 6);
  const loginLimiter = new RateLimiter(opts.loginRateLimit ?? 10, (opts.loginRateLimit ?? 10) / 60);
  const secureCookies = rt.config.publicBaseUrl.startsWith('https://');
  const ctxOf = (req: FastifyRequest): Ctx => rt.ctx(req.actor);

  app.decorateRequest('actor', null as unknown as Actor);

  // allow-forms lets a sample's form fire its submit event (its own script shows the confirmation); form-action 'none'
  // still stops any form from actually being sent anywhere.
  const DEMO_CSP = "default-src 'none'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; font-src 'self'; connect-src 'none'; form-action 'none'; base-uri 'none'; frame-ancestors 'self'; sandbox allow-scripts allow-forms";
  // Security headers for every answer. The API serves no HTML, so the policy can be strict.
  app.addHook('onSend', async (_req, reply) => {
    reply.header('X-Content-Type-Options', 'nosniff');
    reply.header('Referrer-Policy', 'no-referrer');
    // Live previews are the one thing the portal may frame, and only from this site, inside a sandbox.
    if (_req.url.startsWith('/preview/') && reply.statusCode === 200) {
      reply.header('X-Frame-Options', 'SAMEORIGIN');
      reply.header('Content-Security-Policy', PREVIEW_CSP);
      reply.header('Cross-Origin-Resource-Policy', 'same-origin');
      return;
    }
    // Premium demos and sample sites: our own pages with motion scripts, framed only by this site and always in a sandbox
    // (no same-origin access, so a demo can never read the portal's session). Scripts load only from here.
    if ((_req.url.startsWith('/demos/') || _req.url.startsWith('/samples/')) && reply.statusCode < 400) {
      // Decide by the file name, not the content type: a 304 "not changed" reply carries no content type,
      // and the browser merges its headers into the cached page, so a wrong guess here broke repeat visits.
      const isHtml = /(\.html|\/)$/i.test(_req.url.split(/[?#]/)[0]); // a sample site's page is /samples/<id>/
      reply.header('X-Frame-Options', 'SAMEORIGIN');
      reply.header('Cross-Origin-Resource-Policy', 'cross-origin');
      // The sandboxed page has an opaque origin, so its font requests need this to load.
      if (!isHtml) reply.header('Access-Control-Allow-Origin', '*');
      reply.header('Content-Security-Policy', isHtml ? DEMO_CSP : "default-src 'none'; frame-ancestors 'none'");
      return;
    }
    reply.header('X-Frame-Options', 'DENY');
    const ctype = String(reply.getHeader('content-type') ?? '');
    // Same 304 case for the app's own pages: with no content type, judge by the path (a page has no file extension).
    const html = ctype.startsWith('text/html') || (!ctype && reply.statusCode === 304 && /(\.html|\/[^./]*)$/i.test(_req.url.split(/[?#]/)[0]));
    reply.header('Content-Security-Policy', html
      ? "default-src 'self'; img-src 'self' data: https:; style-src 'self' 'unsafe-inline'; script-src 'self'; connect-src 'self'; frame-src 'self' https:; object-src 'none'; base-uri 'none'; form-action 'self'; frame-ancestors 'none'"
      : "default-src 'none'; img-src 'self'; frame-ancestors 'none'");
    reply.header('Cross-Origin-Resource-Policy', 'same-site');
    // API answers can be per-user, so no shared cache (such as a CDN in front, like Vercel's) may keep them.
    if (/^\/(api|mcp|healthz)(\/|$|\?)/.test(_req.url) && !reply.getHeader('cache-control')) reply.header('Cache-Control', 'no-store');
  });

  // Who is calling: an API key, then a session cookie, then nobody.
  app.addHook('onRequest', async (req, reply) => {
    req.actor = ANONYMOUS;
    const header = req.headers.authorization ?? '';
    const bearer = /^Bearer\s+(.+)$/i.exec(header)?.[1]?.trim() ?? (typeof req.headers['x-api-key'] === 'string' ? req.headers['x-api-key'] : '');
    const ctx = rt.ctx();
    if (bearer) {
      const a = await auth.apiKeyActor(ctx, bearer);
      if (!a) throw new DilError('unauthorized', 'This API key is not valid or was revoked', 401);
      req.actor = a;
    } else {
      const tok = cookies(req)[SESSION_COOKIE];
      if (tok) {
        const s = await auth.sessionActor(ctx, tok);
        if (s) {
          // A cookie travels with any request the browser makes, so writes must also carry the CSRF token.
          if (UNSAFE.has(req.method) && req.headers['x-csrf-token'] !== s.csrf && !req.url.startsWith('/api/v1/auth/login')) {
            throw new DilError('csrf', 'This change needs the CSRF token from sign-in in the X-CSRF-Token header', 403);
          }
          req.actor = s.actor;
          req.sessionToken = tok;
        } else {
          reply.header('Set-Cookie', sessionCookie('', 0, secureCookies));
        }
      }
    }
    const key = req.actor.kind === 'anonymous' ? `ip:${req.ip}` : `actor:${req.actor.id}`;
    const isPortalFile = req.method === 'GET' && !/^\/(api|media|mcp)(\/|$|\?)/.test(req.url) && /\.(webp|jpe?g|png|svg|woff2|js|css)(\?|$)/.test(req.url);
    if (!(isPortalFile ? fileLimiter : limiter).take(key)) throw new DilError('rate_limited', 'Too many requests; wait a moment and try again', 429);
    // The portal's own files are public (they hold no data); its data still comes through the API.
    const isPublicPath = req.url.startsWith('/api/v1/auth/') || req.url === '/api/v1/health' || req.url.startsWith('/api/v1/plans')
      || !/^\/(api|media|mcp)(\/|$)/.test(req.url);
    if (req.actor.kind === 'anonymous' && !rt.config.publicRead && !isPublicPath) {
      throw new DilError('unauthorized', 'Sign in or send an API key', 401);
    }
    // Each workspace's plan allows so many API and MCP requests a day; the library has no limit.
    if (!isPublicPath && /^\/(api|mcp)(\/|$)/.test(req.url)) await meterRequest(rt.ctx(req.actor));
  });

  app.setErrorHandler((err: any, req, reply) => {
    if (err instanceof DilError) return reply.status(err.status).send({ error: { code: err.code, message: err.message, details: err.details } });
    if (err instanceof ZodError) {
      return reply.status(400).send({ error: { code: 'bad_request', message: 'Some fields are not valid', details: err.issues.map((i) => ({ path: i.path.join('.'), message: i.message })) } });
    }
    if (err.code === 'FST_REQ_FILE_TOO_LARGE' || err.statusCode === 413) return reply.status(413).send({ error: { code: 'too_large', message: 'The request or file is too large' } });
    if (err.statusCode && err.statusCode < 500) return reply.status(err.statusCode).send({ error: { code: 'bad_request', message: err.message } });
    req.log.error(err);
    return reply.status(500).send({ error: { code: 'internal', message: 'Something went wrong on the server' } });
  });
  let indexHtml: Buffer | null = null;
  const sendIndex = async (_req: FastifyRequest, reply: any) => reply.type('text/html; charset=utf-8').header('Cache-Control', 'no-cache').send(indexHtml);
  app.setNotFoundHandler((req, reply) => {
    // Portal routes are handled in the browser, so unknown non-API pages get the portal's index.html.
    // A missing file (an old /assets/*.js after a rebuild, say) stays a 404 rather than turning into HTML.
    const path = req.url.split('?')[0];
    if (indexHtml && req.method === 'GET' && !/^\/(api|media|mcp|assets)(\/|$)/.test(path) && !/\.[a-z0-9]{1,8}$/i.test(path)) return sendIndex(req, reply);
    return reply.status(404).send({ error: { code: 'not_found', message: `No route for ${req.method} ${req.url.split('?')[0]}` } });
  });

  const q = (req: FastifyRequest) => (req.query ?? {}) as Record<string, unknown>;
  const body = (req: FastifyRequest) => (req.body ?? {}) as Record<string, unknown>;
  const p = (req: FastifyRequest) => req.params as Record<string, string>;

  // ------------------------------------------------------------ health and sign-in
  // /healthz answers as soon as the process is up, without the database: hosts use it to see the
  // service is alive. /api/v1/health also checks the database, so the portal knows it can work.
  const startedAt = new Date().toISOString();
  app.get('/healthz', async () => ({ ok: true, started_at: startedAt }));
  app.get('/api/v1/health', async (_req, reply) => {
    try {
      const w = await one<any>(rt.db, `SELECT
          (SELECT count(*)::int FROM "references" WHERE status='pending_review' AND 'link-out' = ANY(tags)) AS discover_cards,
          (SELECT count(*)::int FROM "references" WHERE status IN ('pending_review','needs_revision','reverification_required') AND NOT ('link-out' = ANY(tags))) AS references,
          (SELECT count(*)::int FROM components WHERE status IN ('pending_review','needs_revision','reverification_required')) AS components`);
      // Counts only, so the owner (and Claude) can see whether anything waits for review without signing in.
      return { ok: true, database: 'up', started_at: startedAt, waiting_for_review: w };
    } catch {
      return reply.status(503).header('Retry-After', '5').send({ ok: false, database: 'down', started_at: startedAt, error: { code: 'unavailable', message: 'The database is not reachable yet' } });
    }
  });

  app.post('/api/v1/auth/login', async (req, reply) => {
    if (!loginLimiter.take(`login:${req.ip}`)) throw new DilError('rate_limited', 'Too many sign-in attempts; wait a minute', 429);
    const r = await auth.login(rt.ctx(), req.body, { userAgent: req.headers['user-agent'], ip: req.ip });
    reply.header('Set-Cookie', sessionCookie(r.token, r.expires_in, secureCookies));
    return { user: r.user, csrf_token: r.csrf, expires_in: r.expires_in };
  });
  app.post('/api/v1/auth/logout', async (req, reply) => {
    if (req.sessionToken) await auth.logout(ctxOf(req), req.sessionToken);
    reply.header('Set-Cookie', sessionCookie('', 0, secureCookies));
    return { signed_out: true };
  });
  // Sign-up, email checks, password resets and invites. Each answers the same whether or not an
  // address is registered, and each is limited per address of the caller like sign-in.
  const accountLimit = (req: FastifyRequest) => {
    if (!loginLimiter.take(`account:${req.ip}`)) throw new DilError('rate_limited', 'Too many attempts; wait a minute', 429);
  };
  app.get('/api/v1/auth/config', async () => ({ signup: rt.config.signup, public_read: rt.config.publicRead }));
  app.get('/api/v1/auth/setup', async () => ops.setupStatus(rt.ctx()));
  app.post('/api/v1/auth/setup', async (req, reply) => { accountLimit(req); return reply.status(201).send(await ops.setupOwner(rt.ctx(), req.body)); });
  app.post('/api/v1/auth/signup', async (req, reply) => { accountLimit(req); return reply.status(202).send(await accounts.signup(rt.ctx(), req.body)); });
  app.post('/api/v1/auth/verify', async (req) => { accountLimit(req); return accounts.verifyEmail(rt.ctx(), req.body); });
  app.post('/api/v1/auth/verify/resend', async (req) => accounts.resendVerification(ctxOf(req)));
  app.post('/api/v1/auth/reset/request', async (req, reply) => { accountLimit(req); return reply.status(202).send(await accounts.requestPasswordReset(rt.ctx(), req.body)); });
  app.post('/api/v1/auth/reset', async (req) => { accountLimit(req); return accounts.resetPassword(rt.ctx(), req.body); });
  app.get('/api/v1/auth/invites/:token', async (req) => { accountLimit(req); return accounts.inviteInfo(rt.ctx(), p(req).token); });
  app.post('/api/v1/auth/invites/:token/accept', async (req, reply) => {
    accountLimit(req);
    const r = await accounts.acceptInvite(ctxOf(req), p(req).token, req.body, { userAgent: req.headers['user-agent'] });
    if (!r.session) return r;
    reply.header('Set-Cookie', sessionCookie(r.session.token, auth.SESSION_TTL_MS / 1000, secureCookies));
    return { joined: r.joined, user: r.user, csrf_token: r.session.csrf };
  });
  app.post('/api/v1/auth/workspace', async (req) => {
    if (!req.sessionToken) throw new DilError('forbidden', 'Only a signed-in person can switch workspaces', 403);
    return auth.switchWorkspace(ctxOf(req), req.sessionToken, String(body(req).workspace_id ?? ''));
  });
  app.get('/api/v1/plans', async () => publicPlans());

  app.get('/api/v1/auth/me', async (req) => {
    if (req.actor.kind === 'anonymous') throw new DilError('unauthorized', 'Not signed in', 401);
    const out: Record<string, unknown> = await auth.me(ctxOf(req));
    if (req.sessionToken) out.csrf_token = (await auth.sessionActor(rt.ctx(), req.sessionToken))?.csrf;
    return out;
  });

  // ------------------------------------------------------------ retrieval (read-only)
  const searchArgs = (req: FastifyRequest, type?: string) => {
    const { q: text, query, type: _t, world, ...rest } = q(req);
    return { ...rest, query: query ?? text, design_world: rest.design_world ?? world, ...(type ? { reference_type: type } : {}) };
  };
  app.get('/api/v1/search', async (req) => {
    const a = searchArgs(req);
    const t = q(req).type;
    return retrieval.searchDesign(ctxOf(req), t && !a.reference_type ? { ...a, reference_type: t } : a);
  });
  app.get('/api/v1/references', async (req) => retrieval.searchDesign(ctxOf(req), searchArgs(req, 'reference')));
  // Parts first: a set of references with light previews and section lists, then only the chosen sections.
  const previewArgs = (req: FastifyRequest) => {
    const { q: text, query, world, ...rest } = q(req);
    return { ...rest, query: query ?? text, design_world: rest.design_world ?? world };
  };
  app.get('/api/v1/previews', async (req) => sections.previewReferences(ctxOf(req), previewArgs(req)));
  app.get('/api/v1/references/:id/overview', async (req) => sections.previewReferences(ctxOf(req), { ...q(req), ids: [p(req).id] }));
  app.get('/api/v1/sections', async (req) => sections.getSections(ctxOf(req), q(req)));
  app.get('/api/v1/references/:id', async (req) => retrieval.getDesignReference(ctxOf(req), p(req).id, q(req).detail_level ?? 2));
  app.get('/api/v1/references/:id/related', async (req) => retrieval.getRelatedReferences(ctxOf(req), { reference_id: p(req).id, ...q(req) }));
  app.get('/api/v1/components', async (req) => retrieval.searchDesign(ctxOf(req), searchArgs(req, 'component')));
  app.get('/api/v1/components/:id', async (req) => {
    const { detail_level, ...rest } = q(req);
    if (detail_level && Number(detail_level) === 1) return retrieval.getDesignReference(ctxOf(req), p(req).id, 1);
    return retrieval.getComponentReference(ctxOf(req), { component_id: p(req).id, ...rest, ...(detail_level ? { detail_level } : {}) });
  });
  // Just the code, ready to copy: React (default) or HTML.
  app.get('/api/v1/components/:id/react', async (req) => retrieval.getComponentCode(ctxOf(req), p(req).id, 'react'));
  app.get('/api/v1/components/:id/code', async (req) => retrieval.getComponentCode(ctxOf(req), p(req).id, q(req).format ?? 'react'));
  app.get('/api/v1/components/:id/related', async (req) => retrieval.getRelatedReferences(ctxOf(req), { reference_id: p(req).id, ...q(req) }));
  app.get('/api/v1/worlds', async (req) => ({ items: await listWorlds(ctxOf(req)) }));
  app.get('/api/v1/worlds/:id', async (req) => retrieval.getDesignReference(ctxOf(req), p(req).id, q(req).detail_level ?? 3));
  app.get('/api/v1/tokens', async (req) => retrieval.searchDesign(ctxOf(req), searchArgs(req, 'token_set')));
  app.get('/api/v1/tokens/:id', async (req) => retrieval.getDesignTokens(ctxOf(req), { reference_id: p(req).id, ...q(req) }));
  app.get('/api/v1/patterns', async (req) => retrieval.searchDesign(ctxOf(req), searchArgs(req, 'pattern')));
  app.get('/api/v1/interactions', async (req) => retrieval.searchDesign(ctxOf(req), searchArgs(req, 'interaction')));
  app.get('/api/v1/anti-patterns', async (req) => retrieval.searchDesign(ctxOf(req), searchArgs(req, 'anti_pattern')));
  app.get('/api/v1/knowledge/:id', async (req) => retrieval.getDesignReference(ctxOf(req), p(req).id, q(req).detail_level ?? 2));
  app.get('/api/v1/taxonomy', async (req) => ({ items: await listTerms(ctxOf(req), q(req).kind as any) }));
  app.post('/api/v1/taxonomy', async (req) => upsertTerm(ctxOf(req), req.body));
  app.delete('/api/v1/taxonomy/:kind/:slug', async (req) => deleteTerm(ctxOf(req), p(req).kind as any, p(req).slug));
  app.get('/api/v1/worlds/:id/profile', async (req) => getWorld(ctxOf(req), p(req).id));
  app.put('/api/v1/worlds/:id', async (req) => upsertWorld(ctxOf(req), { ...body(req), slug: p(req).id }));
  app.delete('/api/v1/worlds/:id', async (req) => deleteWorld(ctxOf(req), p(req).id));
  app.get('/api/v1/knowledge', async (req) => ({ items: await listKnowledge(ctxOf(req), q(req) as any) }));
  app.put('/api/v1/knowledge', async (req) => upsertKnowledge(ctxOf(req), req.body));

  // ------------------------------------------------------------ imports
  app.post('/api/v1/imports/url', async (req, reply) => reply.status(202).send(await imports.createUrlImport(ctxOf(req), req.body)));
  app.post('/api/v1/imports/bulk', async (req, reply) => reply.status(202).send(await imports.createBulkImport(ctxOf(req), req.body)));
  app.post('/api/v1/imports/sitemap', async (req, reply) => reply.status(202).send(await imports.createSitemapImport(ctxOf(req), req.body)));
  app.post('/api/v1/imports/repository', async (req, reply) => reply.status(202).send(await imports.createRepositoryImport(ctxOf(req), req.body)));
  app.post('/api/v1/imports/files', async (req, reply) => {
    if (!req.isMultipart()) throw new DilError('bad_request', 'Send the file as multipart/form-data in a field named file', 400);
    const file = await req.file();
    if (!file) throw new DilError('bad_request', 'No file was sent', 400);
    const buf = await file.toBuffer();
    let options: unknown = {};
    const raw = (file.fields.options as any)?.value;
    if (raw) { try { options = JSON.parse(raw); } catch { throw new DilError('bad_request', 'options must be JSON', 400); } }
    return reply.status(202).send(await imports.createUploadImport(ctxOf(req), { filename: file.filename, body: buf }, options));
  });
  app.get('/api/v1/imports/methods', async () => ({ items: imports.importMethods() }));
  app.get('/api/v1/imports', async (req) => imports.listImports(ctxOf(req), q(req)));
  app.get('/api/v1/imports/:id', async (req) => imports.getImport(ctxOf(req), p(req).id));
  app.post('/api/v1/imports/:id/cancel', async (req) => imports.cancelImport(ctxOf(req), p(req).id));
  app.post('/api/v1/imports/:id/retry', async (req) => imports.retryImport(ctxOf(req), p(req).id));

  // ------------------------------------------------------------ review and curation (curators)
  const typeOf = (id: string) => (/^CMP-/i.test(id) ? 'component' : /^REF-/i.test(id) ? 'reference' : 'unknown');
  app.get('/api/v1/reviews', async (req) => curation.reviewQueue(ctxOf(req), q(req)));
  app.get('/api/v1/reviews/:id/history', async (req) => ({ items: await curation.reviewHistory(ctxOf(req), typeOf(p(req).id), p(req).id) }));
  app.post('/api/v1/reviews/:id/:action', async (req) => {
    const { id, action } = p(req);
    return curation.review(ctxOf(req), typeOf(id), id, action, body(req).note as string | undefined);
  });
  app.patch('/api/v1/references/:id', async (req) => curation.updateReference(ctxOf(req), p(req).id, req.body));
  app.patch('/api/v1/components/:id', async (req) => curation.updateComponent(ctxOf(req), p(req).id, req.body));
  app.post('/api/v1/references', async (req, reply) => reply.status(201).send(await curation.createManualReference(ctxOf(req), req.body)));
  // Discover: link-out cards for work we may not copy. Nothing of the original is stored or served.
  app.get('/api/v1/discover', async (req) => listDiscover(ctxOf(req), req.query));
  app.post('/api/v1/discover', async (req, reply) => reply.status(201).send(await addLinkOut(ctxOf(req), req.body)));
  // Premium demos: our own art-directed motion pages, listed for people and agents.
  // Premium pieces and their looks. ?flat=1 lists every look of every piece as its own item, for agents choosing a design.
  // Premium patterns: the named design ideas behind the pieces, with the pieces and top sites that use each.
  const premiumPatternIndex = () => PREMIUM_PATTERNS.map((pt) => ({
    ...pt,
    pieces: PREMIUM_DEMOS.filter((d) => PREMIUM_GUIDE[d.key].patterns.includes(pt.id)).map((d) => ({ key: d.key, title: d.title, motion: premiumMotionOf(d.key), main: PREMIUM_GUIDE[d.key].patterns[0] === pt.id, url: premiumDemoUrl(d.key) })),
    sites: PREMIUM_SITES.filter((st) => st.patterns?.includes(pt.id)).map((st) => ({ name: st.name, url: st.url })),
  }));
  app.get('/api/v1/premium/patterns', async () => ({ items: premiumPatternIndex(), total: PREMIUM_PATTERNS.length, note: 'Each pattern is a design idea; filter pieces with GET /api/v1/premium?pattern=<id>.' }));
  // Types: what kind of UI each piece is (cards, list, menu, headline…), with counts, so an agent knows how many it can choose from.
  app.get('/api/v1/premium/types', async () => ({ items: premiumTypeIndex(), total: premiumTypeIndex().length, pieces: PREMIUM_DEMOS.length,
    sections: premiumSectionIndex().map(({ id, name, count }) => ({ id, name, count })),
    note: 'A piece has 1-3 types, main first. Filter pieces with GET /api/v1/premium?type=<id>; the catalogue (GET /api/v1/premium/catalogue) lists every piece with its types. sections are the canonical sections (where on the page), in full at GET /api/v1/premium/sections.' }));
  // Canonical sections: where on the page a piece goes, as a short fixed list with counts, synonyms and the pieces' own names.
  app.get('/api/v1/premium/sections', async () => ({ items: premiumSectionIndex(), total: premiumSectionIndex().length, pieces: PREMIUM_DEMOS.length,
    note: 'Filter pieces with GET /api/v1/premium?section=<id>; a synonym works too (process -> how-it-works, timetable -> schedule, staff -> team, get in touch -> contact). count 0 means no piece has that section yet; near names what to try instead (type:<id> is a type). raw lists the pieces\' own free-text section names.' }));
  // The design skill: the method an agent follows to design with the library (purpose, motion, theme, plan,
  // references altered to the brief, critique, credit). Markdown; ?format=skill gives a SKILL.md with front matter.
  const sendDesignSkill = async (req: FastifyRequest, reply: any) => {
    const origin = siteOrigin;
    reply.header('Content-Type', 'text/markdown; charset=utf-8').header('Cache-Control', 'public, max-age=300');
    return reply.send(q(req).format === 'skill' ? premiumDesignSkillFile({ origin }) : premiumDesignSkillMarkdown({ origin }));
  };
  app.get('/api/v1/premium/design-skill', sendDesignSkill);
  app.get('/design-skill.md', sendDesignSkill);
  // What a complete site needs: the general checklist and the pages and essentials per field. Markdown by default,
  // ?field=<id or business word> for one field (404 when none fits), ?format=json for JSON.
  app.get('/api/v1/premium/site-checklist', async (req, reply) => {
    const query = q(req);
    const field = typeof query.field === 'string' ? query.field.slice(0, 80) : '';
    if (field && !findSiteField(field)) {
      return reply.code(404).send({ error: { code: 'not_found', message: `No site checklist for the field "${field}".` }, fields: SITE_FIELDS.map(({ id, name }) => ({ id, name })) });
    }
    if (query.format === 'json') return siteChecklistJson({ field });
    reply.header('Content-Type', 'text/markdown; charset=utf-8').header('Cache-Control', 'public, max-age=300');
    return reply.send(siteChecklistMarkdown({ origin: siteOrigin, field }));
  });
  // Using a piece as a section, and where the shared files live: linked from every context bundle instead of repeated.
  app.get('/api/v1/premium/section-guide', async (req, reply) => {
    reply.header('Content-Type', 'text/markdown; charset=utf-8').header('Cache-Control', 'public, max-age=300');
    return reply.send(premiumSectionGuideMarkdown(siteOrigin));
  });
  // The catalogue: the one page an agent reads first. Markdown by default, JSON with ?format=json.
  app.get('/api/v1/premium/catalogue', async (req, reply) => {
    const origin = siteOrigin;
    if (q(req).format === 'json') return premiumCatalogueJson({ origin });
    reply.header('Content-Type', 'text/markdown; charset=utf-8').header('Cache-Control', 'public, max-age=300');
    return reply.send(premiumCatalogueMarkdown({ origin }));
  });
  app.get('/api/v1/premium', async (req) => {
    const looks = PREMIUM_LOOKS.map(({ v, id, name, kind, mode, font, palette }) => ({ v, id, name, kind, mode, font, palette }));
    const total = { pieces: PREMIUM_DEMOS.length, looks: PREMIUM_DEMOS.length * (looks.length + 1) };
    // Search by need: ?need=scroll effect for a project list (and optionally type, trigger, section, phone=light|medium|heavy, pattern, limit, offset).
    const query = q(req);
    if (query.need || query.trigger || query.section || query.phone || query.pattern || query.type || query.motion) {
      const browsing = !query.need && (query.pattern || query.type || query.motion);
      const found = searchPremium(String(query.need ?? ''), { trigger: query.trigger as string | undefined, section: query.section as string | undefined, phone: query.phone as string | undefined, pattern: query.pattern as string | undefined, type: query.type as string | undefined, motion: query.motion as string | undefined,
        limit: Math.min(PREMIUM_DEMOS.length, Number(query.limit) || (browsing ? PREMIUM_DEMOS.length : 5)), offset: Math.max(0, Number(query.offset) || 0) });
      return {
        items: found.map((it) => ({ ...it, credit: premiumCredit(it), credit_line: premiumCreditLine(it), steps: PREMIUM_STEPS[it.key] ?? [], frames: premiumFrames(it.key) })),
        total: found.total, shown: found.shown, weak_shown: found.weak_shown, offset: found.offset, next_offset: found.next_offset, more: found.more,
        types_asked: found.types_asked, sections_asked: found.sections_asked, motion_asked: found.motion_asked, unmatched_words: found.unmatched_words, suggest: found.suggest,
        library: total,
        note: 'Best fits first. total counts only pieces that really fit (strong evidence for the main words of the need, or the filters alone); library counts the whole collection. Items marked weak: true are near misses, shown after the fits only when all fits are on the first page, and not counted. When few or none fit, suggest names the nearest type, section and motion filters and the closest sample site. section= takes a canonical id or synonym (GET /api/v1/premium/sections). motion is calm, moderate or bold: match it to the business (a query naming the business, like "law firm" or "pub night", ranks the fitting level first; motion= filters). Every piece moves only with its trigger (scroll, cursor, click or drag); nothing plays by itself. See every piece at once: GET /api/v1/premium/catalogue.',
      };
    }
    if (q(req).flat === '1' || q(req).flat === 'true') {
      const items = PREMIUM_DEMOS.flatMap((d) => [
        { key: d.key, title: d.title, look: 'Original', types: premiumTypesOf(d.key), motion: premiumMotionOf(d.key), summary: d.summary, built_with: d.built_with, interaction: d.interaction, layout_why: d.layout_why, guide: PREMIUM_GUIDE[d.key], credit: premiumCredit(d), credit_line: premiumCreditLine(d), from: d.from, url: premiumDemoUrl(d.key), steps: PREMIUM_STEPS[d.key] ?? [], frames: premiumFrames(d.key) },
        ...looks.map((l) => ({ key: d.key, title: `${d.title} · ${l.name}`, look: l.name, kind: l.kind, mode: l.mode, font: l.font, palette: l.palette, types: premiumTypesOf(d.key), motion: premiumMotionOf(d.key), summary: d.summary, built_with: d.built_with, interaction: d.interaction, guide: PREMIUM_GUIDE[d.key], credit: premiumCredit(d), from: d.from, url: premiumLookUrl(d.key, l.v) })),
      ]);
      return { items, total };
    }
    return {
      items: PREMIUM_DEMOS.map((d) => ({ ...d, types: premiumTypesOf(d.key), motion: premiumMotionOf(d.key), guide: PREMIUM_GUIDE[d.key], credit: premiumCredit(d), credit_line: premiumCreditLine(d), url: premiumDemoUrl(d.key), steps: PREMIUM_STEPS[d.key] ?? [], frames: premiumFrames(d.key), context_url: `/api/v1/premium/${d.key}/context`, looks: looks.map((l) => ({ ...l, url: premiumLookUrl(d.key, l.v) })) })),
      looks, total,
      sites: PREMIUM_SITES.map((st) => ({ ...st, piece_url: st.piece ? premiumDemoUrl(st.piece) : null })),
      patterns: PREMIUM_PATTERNS.map((pt) => ({ id: pt.id, name: pt.name, idea: pt.idea, why: pt.why, count: PREMIUM_DEMOS.filter((d) => PREMIUM_GUIDE[d.key].patterns.includes(pt.id)).length })),
      types: premiumTypeIndex().map(({ id, name, what, count, main }) => ({ id, name, what, count, main })),
      motion: premiumMotionIndex().map(({ id, name, what, suits, count }) => ({ id, name, what, suits, count })),
      samples: premiumSamples().map((sm) => sampleSummary(sm)),
      note: 'Our own code. Start with the catalogue (GET /api/v1/premium/catalogue): counts per type, section and pattern, and every piece on one line. sites are top sites from Discover, linked only, each with why its layout works. Each piece has types (what kind of UI, main first), a guide (trigger, use_for, sections, avoid_when, phone_cost) and comes in 6 looks (?v=1..6). Use ?flat=1 to list every look, ?need=<words> to search by need, ?type=<id> to browse one type, ?motion=calm|moderate|bold to match the business. samples are whole example sites by industry (GET /api/v1/premium/samples).',
    };
  });
  // Sample sites by industry: whole example websites built from the pieces, read and checked at start.
  app.get('/api/v1/premium/samples', async (req) => {
    const origin = siteOrigin;
    const industry = typeof q(req).industry === 'string' ? String(q(req).industry).slice(0, 80) : '';
    const field = typeof q(req).field === 'string' ? String(q(req).field).toLowerCase().slice(0, 40) : '';
    const items = findPremiumSamples(industry).filter((sm) => !field || sm.field === field).map((sm) => sampleSummary(sm, origin));
    const fields: Record<string, number> = {};
    for (const sm of premiumSamples()) if (sm.field) fields[sm.field] = (fields[sm.field] ?? 0) + 1;
    return { items, total: items.length, library: premiumSamples().length, industry: industry || null, field: field || null, fields,
      note: items.length ? 'Each sample is a whole site for one industry, with its pages (multi-page samples list several). A field can have several variants: ?field=<id> lists them, and choose_when says when to pick each. Open GET /api/v1/premium/samples/<id> for its sections, the piece each uses (or null for a plain section) and what to avoid; the site itself is at url.'
        : premiumSamples().length ? 'No sample fits that industry. Search pieces by the business instead: GET /api/v1/premium?need=website for a <business> ranks the fitting motion level first.' : 'No sample sites yet.' };
  });
  app.get('/api/v1/premium/samples/:id', async (req) => {
    const id = String(p(req).id ?? '').slice(0, 60);
    const sm = premiumSampleById(id);
    if (!sm) throw notFound('Sample site', id);
    return sampleDetail(sm, siteOrigin);
  });
  // A sample's own page. Only known sample ids (checked at start) map to a file; the folder path is never built from raw input.
  app.get('/samples/:id', async (req, reply) => {
    const sm = premiumSampleById(String(p(req).id ?? ''));
    if (!sm) throw notFound('Sample site', String(p(req).id ?? '').slice(0, 60));
    return reply.redirect(`/samples/${sm.id}/`, 301);
  });
  app.get('/samples/:id/', async (req, reply) => {
    const sm = premiumSampleById(String(p(req).id ?? ''));
    if (!sm) throw notFound('Sample site', String(p(req).id ?? '').slice(0, 60));
    const html = await readFile(`${premiumSamplesDir().replace(/\/+$/, '')}/${sm.id}/index.html`);
    return reply.type('text/html; charset=utf-8').header('Cache-Control', 'public, max-age=300').send(html);
  });
  // Copy for AI: one piece as a Markdown bundle (guide, patterns, steps, frames, credit, looks and its own code).
  // The key must be one of PREMIUM_DEMOS; premiumContext returns null for anything else.
  app.get('/api/v1/premium/:key/context', async (req, reply) => {
    const key = String(p(req).key ?? '');
    const text = /^[a-z0-9-]{1,60}$/.test(key) ? premiumContext(key, { origin: siteOrigin }) : null;
    if (!text) throw notFound('Premium piece', key.slice(0, 60));
    reply.header('Content-Type', 'text/markdown; charset=utf-8').header('Cache-Control', 'public, max-age=300');
    return reply.send(text);
  });
  // The premium filter as a dry run: what it would keep and hide, and why. Read-only; it changes nothing.
  app.get('/api/v1/discover/quality-dry-run', async (req) => premiumDryRun(ctxOf(req), { sample: Number(q(req).sample) || 20 }));
  app.post('/api/v1/discover/previews', async (req) => refreshLinkPreviews(ctxOf(req)));
  app.post('/api/v1/discover/:id/preview', async (req) => refreshLinkPreviews(ctxOf(req), (req.params as any).id));
  // A public CodePen pen pasted in by a curator (HTML and CSS only); it waits in the review queue.
  app.post('/api/v1/imports/codepen', async (req, reply) => reply.status(201).send(await importCodepen(ctxOf(req), req.body)));
  app.post('/api/v1/components', async (req, reply) => reply.status(201).send(await curation.createManualComponent(ctxOf(req), req.body)));
  app.get('/api/v1/references/:id/segments', async (req) => ({ items: await curation.listSegments(ctxOf(req), p(req).id, { includeInactive: q(req).all === 'true' }) }));
  app.post('/api/v1/references/:id/segments', async (req) => curation.editSegments(ctxOf(req), p(req).id, req.body));
  app.post('/api/v1/references/:id/reanalyse', async (req, reply) => reply.status(202).send(await reanalyseReference(ctxOf(req), p(req).id, { review: body(req).review !== false })));
  app.post('/api/v1/references/:id/rebuild-components', async (req, reply) => reply.status(202).send(await rebuildComponents(ctxOf(req), p(req).id)));
  const imageUpload = (type: 'reference' | 'component') => async (req: FastifyRequest, reply: any) => {
    if (!req.isMultipart()) throw new DilError('bad_request', 'Send the image as multipart/form-data in a field named file', 400);
    const file = await req.file({ limits: { fileSize: curation.IMAGE_MAX_BYTES } });
    if (!file) throw new DilError('bad_request', 'No file was sent', 400);
    const buf = await file.toBuffer();
    const fields = Object.fromEntries(Object.entries(file.fields).filter(([k]) => k !== 'file').map(([k, v]: [string, any]) => [k, v?.value]));
    return reply.status(201).send(await curation.attachImage(ctxOf(req), type, p(req).id, { filename: file.filename, body: buf }, fields));
  };
  app.post('/api/v1/references/:id/images', imageUpload('reference'));
  app.post('/api/v1/components/:id/images', imageUpload('component'));
  app.get('/api/v1/relations', async (req) => ({ items: await curation.listRelations(ctxOf(req), String(q(req).type ?? ''), String(q(req).id ?? '')) }));
  app.post('/api/v1/relations', async (req, reply) => reply.status(201).send(await curation.addRelation(ctxOf(req), req.body)));
  app.delete('/api/v1/relations/:id', async (req) => curation.removeRelation(ctxOf(req), Number(p(req).id)));

  // ------------------------------------------------------------ administration
  // ------------------------------------------------------------ the caller's workspace
  app.get('/api/v1/workspaces', async (req) => ({ items: ((await auth.me(ctxOf(req))) as any).workspaces ?? [] }));
  app.post('/api/v1/workspaces', async (req, reply) => reply.status(201).send(await createWorkspace(ctxOf(req), req.body)));
  app.patch('/api/v1/workspace', async (req) => renameWorkspace(ctxOf(req), req.body));
  app.get('/api/v1/workspace/usage', async (req) => {
    if (req.actor.kind === 'anonymous') throw new DilError('unauthorized', 'Sign in or send an API key', 401);
    return workspaceUsage(ctxOf(req));
  });
  app.get('/api/v1/admin/invites', async (req) => ({ items: await accounts.listInvites(ctxOf(req)) }));
  app.post('/api/v1/admin/invites', async (req, reply) => reply.status(201).send(await accounts.createInvite(ctxOf(req), req.body)));
  app.delete('/api/v1/admin/invites/:id', async (req) => accounts.revokeInvite(ctxOf(req), p(req).id));
  app.delete('/api/v1/admin/members/:id', async (req) => auth.removeMember(ctxOf(req), p(req).id));

  // ------------------------------------------------------------ owner panel
  app.get('/api/v1/owner/stats', async (req) => owner.systemStats(ctxOf(req)));
  app.get('/api/v1/owner/workspaces', async (req) => ({ items: await owner.listWorkspaces(ctxOf(req), q(req)) }));
  app.get('/api/v1/owner/workspaces/:id', async (req) => owner.getWorkspace(ctxOf(req), p(req).id));
  app.patch('/api/v1/owner/workspaces/:id', async (req) => owner.updateWorkspace(ctxOf(req), p(req).id, req.body));
  app.get('/api/v1/owner/users', async (req) => ({ items: await owner.listAllUsers(ctxOf(req), q(req)) }));
  app.patch('/api/v1/owner/users/:id', async (req) => owner.updateAnyUser(ctxOf(req), p(req).id, req.body));
  app.get('/api/v1/owner/ops', async (req) => ops.opsStatus(ctxOf(req)));
  app.post('/api/v1/owner/ops/:name', async (req) => ops.runOp(ctxOf(req), p(req).name, req.body, {
    migrate: () => runMigrations(rt, (m) => req.log.info(m)),
    loadKit: (repository, files) => loadRepository(ctxOf(req), { url: repository, ref: 'HEAD', paths: [], sparse: files }),
  }));
  app.get('/api/v1/owner/audit', async (req) => ({ items: await owner.ownerAudit(ctxOf(req), q(req)) }));

  app.get('/api/v1/admin/users', async (req) => ({ items: await auth.listUsers(ctxOf(req)) }));
  app.post('/api/v1/admin/users', async (req, reply) => reply.status(201).send(await auth.createUser(ctxOf(req), req.body)));
  app.patch('/api/v1/admin/users/:id', async (req) => auth.updateUser(ctxOf(req), p(req).id, req.body));
  app.get('/api/v1/admin/api-keys', async (req) => ({ items: await auth.listApiKeys(ctxOf(req)) }));
  app.post('/api/v1/admin/api-keys', async (req, reply) => reply.status(201).send(await auth.createApiKey(ctxOf(req), req.body)));
  app.delete('/api/v1/admin/api-keys/:id', async (req) => auth.revokeApiKey(ctxOf(req), p(req).id));
  // The AI settings and the work queue are shared by every workspace, so only the library's team sees them.
  app.get('/api/v1/admin/ai', async (req) => { requireLibraryCurator(req.actor); return aiStatus(ctxOf(req)); });
  app.get('/api/v1/admin/jobs', async (req) => { requireLibraryCurator(req.actor); return queueStats(rt.db); });
  app.get('/api/v1/admin/audit', async (req) => ({ items: await auth.listAudit(ctxOf(req), q(req)) }));

  // ------------------------------------------------------------ MCP over HTTP
  // Stateless Streamable HTTP: one short-lived MCP server per request, with the caller's own role.
  app.post('/mcp', async (req, reply) => {
    const server = createMcpServer(ctxOf(req));
    const transport = new StreamableHTTPServerTransport({ sessionIdGenerator: undefined, enableJsonResponse: true });
    reply.raw.on('close', () => { void transport.close(); void server.close(); });
    await server.connect(transport);
    reply.hijack();
    await transport.handleRequest(req.raw, reply.raw, req.body);
  });
  const mcpMethodNotAllowed = async (_req: FastifyRequest, reply: any) =>
    reply.status(405).header('Allow', 'POST').send({ jsonrpc: '2.0', error: { code: -32000, message: 'Use POST; this MCP endpoint keeps no sessions' }, id: null });
  app.get('/mcp', mcpMethodNotAllowed);
  app.delete('/mcp', mcpMethodNotAllowed);

  // ------------------------------------------------------------ media
  // Only stored images are served, and only when the caller may see the item they belong to.
  // Page snapshots, styles and inspections never leave through this route.
  app.get('/media/*', async (req, reply) => {
    const key = (p(req)['*'] ?? '').toString();
    if (!key || key.includes('..') || key.startsWith('/') || key.includes('\\')) throw notFound('Media', key);
    const owner = await mediaOwner(rt, key);
    if (!owner) throw notFound('Media', key);
    // Approved, unrestricted library images are public; a workspace's own images are private to it.
    const visible = owner.status === 'approved' && !owner.restricted && owner.workspace_id === LIBRARY;
    if (!isVisible({ actor: req.actor } as any, owner)) throw notFound('Media', key);
    if (!(await rt.storage.exists(key))) throw notFound('Media', key);
    const buf = await rt.storage.get(key);
    reply.header('Content-Type', owner.mediaType);
    reply.header('Cache-Control', visible ? 'public, max-age=3600' : 'private, no-store');
    reply.header('Content-Disposition', 'inline');
    return reply.send(buf);
  });

  // ------------------------------------------------------------ for agents: llms.txt
  // A plain-text map for AI agents at a fixed address of its own. People and agents get the same
  // pages everywhere else; nothing changes by who is asking.
  // The short map (under about 8 KB, so fetch tools do not cut it off); the long index is /llms-full.txt.
  app.get('/llms.txt', async (req, reply) => {
    reply.header('Content-Type', 'text/plain; charset=utf-8').header('Cache-Control', 'public, max-age=300');
    return reply.send(llmsTxtShort(siteOrigin));
  });
  app.get('/llms-full.txt', async (req, reply) => {
    const origin = siteOrigin;
    // The public component gallery was retired on 24 Dec 2026 at the owner's request; Premium is the part to build from.
    const pieces = PREMIUM_DEMOS.map((d) => {
      const c = premiumCredit(d);
      const pats = PREMIUM_GUIDE[d.key].patterns.map((id) => PREMIUM_PATTERNS.find((pt) => pt.id === id)?.name).filter(Boolean).join(', ');
      const from = c.site ? ` Idea from ${c.site.name} (${c.site.url}).` : c.reel ? ` Idea from a reel (${c.reel.url}).` : '';
      return `- [${d.title}](${origin}${premiumDemoUrl(d.key)}): ${d.summary} Types: ${premiumTypesOf(d.key).join(', ') || 'none yet'}. Motion: ${premiumMotionOf(d.key)}. Trigger: ${d.interaction}. Pattern: ${pats}.${from} Copy for AI: ${origin}/api/v1/premium/${d.key}/context`;
    });
    const samples = premiumSamples();
    const motion = premiumMotionIndex();
    const text = [
      '# Design Library (Agent Design Library)',
      '',
      `> A design-reference library for coding agents: ${PREMIUM_DEMOS.length} Premium motion pieces of our own code (each a self-contained page with a when-to-use guide, a motion level and a credit), sample websites by industry, and Discover: live sites to study by link. Read it over REST (no key needed) or MCP at ${origin}/mcp.`,
      '',
      '## Start here',
      '',
      `Read these first, in order. 0. [Design skill](${origin}/api/v1/premium/design-skill): the method (purpose, motion level, theme, page plan, few references altered to the brief, critique, one-line credits). The short map is ${origin}/llms.txt.`,
      `1. [Premium catalogue](${origin}/api/v1/premium/catalogue): counts per type, motion level, section and pattern, every piece on one line, the sample sites and how to choose (?format=json for JSON; search_premium with catalogue true over MCP).`,
      `2. [Sample sites by industry](${origin}/api/v1/premium/samples): whole example sites (?industry=law); ${samples.length ? `${samples.length} now: ${samples.map((sm) => `${sm.industry} (${sm.motion_level})`).join(', ')}` : 'none yet'}. One with its sections: /api/v1/premium/samples/<id>.`,
      `3. [Agent guide](${origin}/agents.md): plain Markdown on searching, filters, paging, samples, using a piece as a section, MCP tools and curl examples.`,
      `4. [Site checklist](${origin}/api/v1/premium/site-checklist): what a complete site needs before you finish (every page the field needs, no dead links, forms and bookings to a confirmation, legal and 404 pages); ?field=<id> for one field, ?format=json.`,
      '',
      `Match the motion to the business: ${motion.map((m) => `${m.id} (${m.count}) for ${m.suits.slice(0, 3).join(', ')}`).join('; ')}. A query naming the business ranks the fitting level first (e.g. ${origin}/api/v1/premium?need=website%20for%20a%20law%20firm); motion=calm|moderate|bold filters.`,
      '',
      `Search: ${origin}/api/v1/premium?need=<words>&type=<id>&section=<id>&pattern=<id>&motion=<level>&limit=<n>&offset=<n> (every answer says total: only pieces that really fit; near misses are marked weak: true and not counted; suggest names the nearest filters and sample when few or none fit). Canonical sections with counts: ${origin}/api/v1/premium/sections. One piece with its code: ${origin}/api/v1/premium/<key>/context.`,
      `Each piece is a full-screen demo: build it as one section of a normal page (${origin}/api/v1/premium/section-guide) and keep the other sections plain.`,
      '',
      'The long index follows: every piece, top sites, patterns and rules.',
      '',
      '## More entry points',
      `- [Premium types](${origin}/api/v1/premium/types): what kind of UI each piece is, with counts; filter with ?type=<id>, e.g. ${origin}/api/v1/premium?type=card`,
      `- [Agent guide page](${origin}/agents): the same guide for people (a JavaScript page; agents read ${origin}/agents.md)`,
      `- [Premium by need](${origin}/api/v1/premium?need=scroll%20effect%20for%20a%20project%20list): the best pieces for a need, each with its types, motion level, its guide (use_for, sections, avoid_when, phone_cost), its page and its credit. Add type=<id>, motion=, trigger=scroll|cursor|click|drag, section= or phone=light. Every answer says total (only real fits; near misses are marked weak), shown, more and, when few fit, suggest; page with offset=`,
      `- [Every premium piece and look](${origin}/api/v1/premium?flat=1)`,
      `- [Copy for AI: one piece with its code](${origin}/api/v1/premium/record-wall/context): Markdown with how to use it as a section, the guide, motion level, patterns, what happens step by step, still frames, credit, looks and the page's own code. Use /api/v1/premium/<key>/context, or search_premium with key over MCP`,
      `- [Discover](${origin}/api/v1/discover?limit=20): live websites we link to but do not copy; add query=dark serif or motion=true. Point people to the link; never copy the site`,
      `- [Reference previews](${origin}/api/v1/previews?limit=5) and [chosen sections](${origin}/api/v1/sections?ids=SEG-0001): parts of whole pages inside a token budget`,
      `- MCP server: ${origin}/mcp (Streamable HTTP, read-only). Tools: search_premium (design_skill, site_checklist, catalogue, need, type, section, pattern, motion, key, samples, industry), search_discover, search_design, get_design_reference, get_design_tokens, get_related_references, preview_references, get_sections, get_component_reference (a workspace's own components only)`,
      '',
      ...(samples.length ? [`## Sample sites by industry (${samples.length})`, ...samples.map((sm) => `- [${sm.title}](${origin}${sm.url}): ${sm.industry}, ${sm.motion_level}. Visitor goal: ${sm.visitor_goal} Pieces: ${sm.pieces_used.join(', ') || 'none'}. Details: ${origin}/api/v1/premium/samples/${sm.id}`), ''] : []),
      `## Premium pieces (${PREMIUM_DEMOS.length}, each in ${PREMIUM_LOOKS.length + 1} looks with ?v=1..${PREMIUM_LOOKS.length})`,
      ...pieces,
      '',
      `## Top sites from Discover (${PREMIUM_SITES.length}, linked only)`,
      'Picked by looking at each site for a distinct look and content placed with intent. Study them on their own pages; never copy them.',
      ...PREMIUM_SITES.map((st) => `- [${st.name}](${st.url}): ${st.why}${st.piece ? ` Our own piece from the idea: ${origin}${premiumDemoUrl(st.piece)}` : ''}`),
      '',
      `## Premium patterns (${PREMIUM_PATTERNS.length}): the design idea behind each piece`,
      `Filter with ${origin}/api/v1/premium?pattern=<id>, or list them with ${origin}/api/v1/premium/patterns.`,
      ...premiumPatternIndex().map((pt) => `- ${pt.name} (\`${pt.id}\`): ${pt.idea} Why it works: ${pt.why} Pieces: ${pt.pieces.map((x) => x.key).join(', ')}.`),
      '',
      '## Rules',
      '- Only items a person has approved are served; premium pieces are our own code.',
      '- Keep the credit that comes with each piece and card.',
      '- "observed" is measured, "inferred" is a best guess, "recommended" is advice.',
      '- Discover sites and reference entries are for inspiration and measurement. Do not copy their protected assets, code or fonts.',
      '',
    ].join('\n');
    reply.header('Content-Type', 'text/plain; charset=utf-8').header('Cache-Control', 'public, max-age=300');
    return reply.send(text);
  });

  // The agent guide as plain Markdown, for agents that cannot run the portal's JavaScript page at /agents.
  app.get('/agents.md', async (req, reply) => {
    reply.header('Content-Type', 'text/markdown; charset=utf-8').header('Cache-Control', 'public, max-age=300');
    return reply.send(agentGuideMarkdown(siteOrigin));
  });

  // ------------------------------------------------------------ live previews
  // A component's stored code as a page for a sandboxed frame: no scripts, nothing loaded from outside.
  // It follows the component's own visibility, so drafts are for curators only.
  app.get('/preview/components/:id', async (req, reply) => {
    const r = await componentPreview(ctxOf(req), p(req).id, { background: (req.query as any)?.bg });
    reply.header('Content-Type', 'text/html; charset=utf-8');
    reply.header('Cache-Control', r.public ? 'public, max-age=600' : 'private, no-store');
    return reply.send(r.html);
  });

  // ------------------------------------------------------------ portal
  // The built web portal (apps/web/dist), when present. Unknown non-API paths fall back to index.html.
  const webDist = opts.webDist ?? fileURLToPath(new URL('../../web/dist/', import.meta.url));
  if (existsSync(`${webDist}/index.html`)) {
    await app.register(fastifyStatic, {
      root: webDist, prefix: '/', wildcard: false, index: false, cacheControl: false,
      // Built files carry a hash in their name, so they never change. Prints change only when a design does.
      setHeaders: (reply, path) => {
        const rel = path.slice(webDist.length).replace(/^\/+/, '');
        reply.header('Cache-Control', rel.startsWith('assets/') ? 'public, max-age=31536000, immutable' : rel.startsWith('prints/') ? 'public, max-age=86400' : 'public, max-age=0');
      },
    });
    indexHtml = await readFile(`${webDist}/index.html`);
    app.get('/', sendIndex);
  }

  // Request counts are kept in memory for half a minute, then written. They are written on stop too,
  // so a host putting the service to sleep loses at most that half minute.
  const flusher = setInterval(() => { flushUsage(rt.db).catch(() => {}); }, 30_000);
  flusher.unref();
  app.addHook('onClose', async () => { clearInterval(flusher); await flushUsage(rt.db).catch(() => {}); });

  return app;
}

const EXT_TYPES: Record<string, string> = { png: 'image/png', jpg: 'image/jpeg', jpeg: 'image/jpeg', webp: 'image/webp' };

/**
 * Finds what a stored file belongs to, so the media route can apply that item's visibility.
 * Only image files are ever resolved; HTML snapshots, CSS and inspection JSON stay private.
 */
async function mediaOwner(rt: Runtime, key: string): Promise<{ status: string; restricted: boolean; workspace_id: string; mediaType: string } | null> {
  const ext = /\.([a-z0-9]+)$/i.exec(key)?.[1]?.toLowerCase() ?? '';
  const art = await one(rt.db, `SELECT owner_type, owner_id, media_type FROM artifacts WHERE storage_key=$1 LIMIT 1`, [key]);
  const mediaType = art?.media_type ?? EXT_TYPES[ext];
  if (!mediaType || !MEDIA_TYPES_SERVED.has(mediaType)) return null;
  let row: any = null;
  if (art?.owner_type === 'component') row = await one(rt.db, 'SELECT status, restricted, workspace_id FROM components WHERE id=$1', [art.owner_id]);
  else if (art?.owner_type === 'reference') row = await one(rt.db, 'SELECT status, restricted, workspace_id FROM "references" WHERE id=$1', [art.owner_id]);
  if (!row && !art) {
    row = await one(rt.db, 'SELECT status, restricted, workspace_id FROM components WHERE thumbnail_key=$1 LIMIT 1', [key])
      ?? await one(rt.db, 'SELECT status, restricted, workspace_id FROM "references" WHERE thumbnail_key=$1 LIMIT 1', [key])
      ?? await one(rt.db, `SELECT r.status, r.restricted, r.workspace_id FROM captures c JOIN pages pg ON pg.id=c.page_id JOIN "references" r ON r.id=pg.reference_id WHERE c.screenshot_key=$1 LIMIT 1`, [key]);
  }
  if (!row) return null;
  return { status: row.status, restricted: !!row.restricted, workspace_id: row.workspace_id ?? LIBRARY, mediaType };
}
