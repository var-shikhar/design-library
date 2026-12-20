import { z } from 'zod';
import type { Ctx } from '../context.ts';
import { audit, canSeeUnapproved, requireRole, visibleSql } from '../context.ts';
import { many, one } from '../db/index.ts';
import { randomUUID } from 'node:crypto';
import { slug } from '../domain/schemas.ts';
import { createManualReference, review } from './curation.ts';
import * as cheerio from 'cheerio';
import { DilError, notFound } from '../errors.ts';
import { safeFetch, validateUrl } from '../security/net.ts';
import { netPolicy } from '../capture/factory.ts';
import { fetchRobots, pathOf } from '../adapters/url.ts';
import { robotsAllows } from '../adapters/robots.ts';
import { GALLERIES, GENRE_NAMES, type Gallery, type GalleryPick } from '../recreate/galleries.ts';
import { kindOf, styleFromHtml, styleWithoutPage, STYLE_VERSION, type DiscoverStyle } from './discoverStyle.ts';


/**
 * Discover: other people's work we may not copy, shown as link-out cards. A card holds the name, who
 * made it and where, a short description in our own words and a link to the original. Nothing of
 * theirs is hosted here: no code, previews, pictures or their own wording.
 *
 * Entries are reference-only rows (no open licence found, nothing copied). Only reviewed ones are
 * public; curators can also see their drafts.
 */

const bool = z.preprocess((v) => (v === 'true' ? true : v === 'false' ? false : v), z.boolean());
export const discoverQuery = z.object({
  query: z.string().trim().max(200).optional(),
  tag: slug.optional(),
  include_unapproved: bool.default(false),
  /** Only sites whose style notes show real motion (3D, GSAP, Lottie, page transitions and the like). */
  motion: bool.default(false),
  limit: z.coerce.number().int().min(1).max(200).default(60),
  offset: z.coerce.number().int().min(0).max(100_000).default(0),
}).strict();

export interface DiscoverCard {
  id: string;
  name: string;
  url: string;
  site: string;
  author: string | null;
  description: string;
  tags: string[];
  credit: string | null;
  /** The gallery where we found it, with the address of its review page there. */
  found_on: { name: string; url: string } | null;
  /** How the card can show the original, always loaded from the owner's own servers. */
  preview: LinkPreview;
  /** Short style notes in our own words (kind of site, theme, type, motion, mood), or null until checked. */
  style: DiscoverStyle | null;
  status?: string;
}

/**
 * What we may show of the original without copying it: its official embed (CodePen), the share image
 * the page itself publishes (og:image, loaded from their server), and whether the page lets other sites
 * frame it (X-Frame-Options and CSP frame-ancestors). Nothing is downloaded or stored but these facts.
 */
export interface LinkPreview {
  image: string | null;
  embed: string | null;
  frameable: boolean;
  checked_at?: string;
  note?: string;
}

const PEN = /^https:\/\/codepen\.io\/([A-Za-z0-9_-]{1,60})\/(?:pen|details|full|embed)\/([A-Za-z0-9]{3,20})\/?$/;
/** CodePen's own embed of a pen, in click-to-run mode. */
export function codepenEmbed(url: string): string | null {
  const m = PEN.exec(url.split(/[?#]/)[0]!);
  return m ? `https://codepen.io/${m[1]}/embed/preview/${m[2]}?default-tab=result` : null;
}

/** Reads the frame rules a page sends. Only a page that sets no rule, or allows every site, can be framed. */
export function allowsFraming(headers: Record<string, string>): boolean {
  if (headers['x-frame-options']?.trim()) return false;
  const csp = headers['content-security-policy'] ?? '';
  const fa = /(?:^|;)\s*frame-ancestors\s+([^;]*)/i.exec(csp);
  if (!fa) return true;
  return fa[1]!.trim().split(/\s+/).some((s) => s === '*' || s === 'https:');
}

/** The page's share image, as an absolute https address on a public host, or null. */
export function shareImage(html: string, base: string, allowPrivateHosts: string[] = []): string | null {
  const $ = cheerio.load(html);
  const raw = ['meta[property="og:image:secure_url"]', 'meta[property="og:image"]', 'meta[name="og:image"]', 'meta[name="twitter:image"]', 'meta[property="twitter:image"]']
    .map((sel) => $(sel).first().attr('content')?.trim()).find(Boolean);
  if (!raw) return null;
  try {
    const u = new URL(raw, base);
    if (u.protocol !== 'https:' && !allowPrivateHosts.includes(u.hostname)) return null;
    validateUrl(u.toString(), { allowPrivateHosts });
    return u.toString().length <= 2048 ? u.toString() : null;
  } catch { return null; }
}

/**
 * Looks at the original once, the way a link preview does: it reads robots.txt, then the page's headers
 * and meta tags. It keeps only the share image's address and whether framing is allowed.
 */
export async function inspectLinkOut(ctx: Ctx, url: string): Promise<LinkPreview> {
  const embed = codepenEmbed(url);
  const at = new Date().toISOString();
  try {
    const robots = await fetchRobots(ctx, url);
    if (robots.text && !robotsAllows(robots.text, pathOf(url))) {
      return { image: null, embed, frameable: false, checked_at: at, note: 'The site asks robots not to read this page, so only the link is shown.' };
    }
    const r = await safeFetch(url, { ...netPolicy(ctx.config), maxBytes: 2_000_000 });
    if (r.status < 200 || r.status >= 300) return { image: null, embed, frameable: false, checked_at: at, note: `The page answered HTTP ${r.status}.` };
    const html = /html/i.test(r.headers['content-type'] ?? 'text/html') ? r.body.toString('utf8') : '';
    return {
      image: html ? shareImage(html, r.url, ctx.config.security.allowPrivateHosts) : null,
      embed,
      // The live view needs both: framing allowed, and an https page so the browser loads it.
      frameable: allowsFraming(r.headers) && /^https:/.test(r.url),
      checked_at: at,
    };
  } catch (e) {
    if (e instanceof DilError && e.code === 'blocked_url') throw e;
    return { image: null, embed, frameable: false, checked_at: at, note: 'The page could not be read just now.' };
  }
}

const previewOf = (raw: any, url: string): LinkPreview => {
  const p = raw && typeof raw === 'object' ? raw : {};
  const image = typeof p.image === 'string' && /^https?:\/\//.test(p.image) ? p.image : null;
  return { image, embed: codepenEmbed(url), frameable: p.frameable === true, ...(p.checked_at ? { checked_at: p.checked_at } : {}), ...(p.note ? { note: p.note } : {}) };
};

const foundOnOf = (raw: any): DiscoverCard['found_on'] =>
  raw && typeof raw.name === 'string' && typeof raw.url === 'string' && /^https:\/\//.test(raw.url) ? { name: raw.name, url: raw.url } : null;

const siteOf = (u: string) => { try { return new URL(u).hostname.replace(/^www\./, ''); } catch { return ''; } };

/** The motion kinds that make a site worth studying for movement; a plain video or canvas does not count. */
export const MOTION_KINDS = ['3D or WebGL', '3D (Spline)', 'GSAP animation', 'Lottie animation', 'page transitions', 'Framer Motion', 'Rive animation', 'smooth scrolling'];

export async function listDiscover(ctx: Ctx, raw: unknown) {
  const f = discoverQuery.parse(raw ?? {});
  const unapproved = f.include_unapproved && canSeeUnapproved(ctx.actor);
  const p: unknown[] = [];
  const w = [visibleSql('r', ctx.actor, p, unapproved), `r.url ~* '^https?://'`,
    // Reference-only: nothing of the original was copied, and its rights do not allow reuse.
    `coalesce(pr.reconstruction_status, 'reference_only') = 'reference_only'`,
    `coalesce(pr.permission_status, 'unknown') NOT IN ('public_licence','granted','owned')`,
    // One card per site: hide a link-out when an older one with the same address and status exists.
    `NOT ('link-out' = ANY(r.tags) AND EXISTS (SELECT 1 FROM "references" d WHERE d.url = r.url AND d.status = r.status
       AND 'link-out' = ANY(d.tags) AND (d.created_at, d.id) < (r.created_at, r.id)))`];
  if (f.query) {
    // Every word must match the name, the description, the author or the style notes.
    for (const word of f.query.split(/\s+/).filter(Boolean).slice(0, 8)) {
      p.push(word);
      const n = p.length;
      w.push(`(r.title ILIKE '%' || $${n} || '%' OR r.summary ILIKE '%' || $${n} || '%' OR pr.original_author ILIKE '%' || $${n} || '%' OR r.analysis->'style'->>'line' ILIKE '%' || $${n} || '%')`);
    }
  }
  if (f.tag) { p.push(f.tag); w.push(`$${p.length} = ANY(r.tags)`); }
  if (f.motion) { p.push(MOTION_KINDS); w.push(`coalesce(r.analysis->'style'->'motion', '[]'::jsonb) ?| $${p.length}::text[]`); }
  const counted = await many(ctx.db, `SELECT count(*)::int AS n FROM "references" r LEFT JOIN provenance_records pr ON pr.owner_type='reference' AND pr.owner_id=r.id WHERE ${w.join(' AND ')}`, p);
  const total = (counted[0] as any)?.n ?? 0;
  p.push(f.limit, f.offset);
  const rows = await many(ctx.db,
    `SELECT r.id, r.title, r.url, r.summary, r.tags, r.status, r.analysis->>'summary' AS short, r.analysis->'link_preview' AS link_preview, r.analysis->'found_on' AS found_on, r.analysis->'style' AS style, pr.original_author, pr.attribution
       FROM "references" r LEFT JOIN provenance_records pr ON pr.owner_type='reference' AND pr.owner_id=r.id
      WHERE ${w.join(' AND ')} ORDER BY r.created_at DESC, r.id LIMIT $${p.length - 1} OFFSET $${p.length}`, p);
  const items: DiscoverCard[] = rows.map((r: any) => ({
    id: r.id, name: r.title, url: r.url, site: siteOf(r.url), author: r.original_author ?? null,
    description: String(r.short || r.summary || '').split('\n\n')[0]!.slice(0, 400),
    tags: r.tags ?? [], credit: r.attribution ?? null, found_on: foundOnOf(r.found_on), preview: previewOf(r.link_preview, r.url),
    style: r.style && typeof r.style === 'object' && typeof r.style.line === 'string' ? r.style : null,
    ...(r.status !== 'approved' ? { status: r.status } : {}),
  }));
  return { items, total, offset: f.offset, note: 'Link-outs only. Nothing on these cards is copied from the original; open the link to see it on its own site.' };
}

export const linkOutInput = z.object({
  name: z.string().trim().min(1).max(200),
  url: z.string().trim().url().max(2048).regex(/^https?:\/\//i, 'Give an http or https address'),
  author: z.string().trim().max(200).optional(),
  /** Written by the curator. Do not paste the original's own description. */
  description: z.string().trim().min(10).max(600),
  tags: z.array(slug).max(12).default([]),
  /** The gallery or showcase where the curator found it, and its review page there. */
  found_on: z.object({
    name: z.string().trim().min(1).max(100),
    url: z.string().trim().url().max(2048).regex(/^https:\/\//i, 'Give an https address'),
  }).strict().optional(),
}).strict();

/** A curator adds a link-out. It starts in the review queue like every other entry. */
export async function addLinkOut(ctx: Ctx, raw: unknown, opts: { inspect?: boolean } = {}) {
  const v = linkOutInput.parse(raw);
  const site = siteOf(v.url);
  const created: any = await createReference(ctx, v, site);
  if (v.found_on) {
    await ctx.db.query(`UPDATE "references" SET analysis = jsonb_set(coalesce(analysis, '{}'::jsonb), '{found_on}', $2::jsonb) WHERE id=$1`, [created.id, JSON.stringify(v.found_on)]);
  }
  if (opts.inspect !== false) {
    created.preview = await savePreview(ctx, created.id, v.url);
    created.style = await saveStyle(ctx, created.id, v.url, ['link-out', ...v.tags]);
  }
  return created;
}

/**
 * Reads the original's home page once for style notes: theme colour, font and script names, how it was
 * built and how long it is. Respects robots.txt. Keeps none of the page's own text.
 */
export async function inspectStyle(ctx: Ctx, url: string, tags: string[]): Promise<DiscoverStyle> {
  const kind = kindOf(url, tags);
  try {
    const robots = await fetchRobots(ctx, url);
    if (robots.text && !robotsAllows(robots.text, pathOf(url))) return styleWithoutPage(kind, 'The site asks robots not to read this page.');
    const r = await safeFetch(url, { ...netPolicy(ctx.config), maxBytes: 2_000_000 });
    if (r.status < 200 || r.status >= 300) return styleWithoutPage(kind, `The page answered HTTP ${r.status}.`);
    const html = /html/i.test(r.headers['content-type'] ?? 'text/html') ? r.body.toString('utf8') : '';
    if (!html) return styleWithoutPage(kind, 'The page sent no HTML.');
    return styleFromHtml(html, kind, undefined, await mainStylesheet(ctx, html, r.url));
  } catch (e) {
    if (e instanceof DilError && e.code === 'blocked_url') throw e;
    return styleWithoutPage(kind, 'The page could not be read just now.');
  }
}

/** The page's first stylesheet, read only for its colours and font names, when robots.txt allows it. */
async function mainStylesheet(ctx: Ctx, html: string, base: string): Promise<string> {
  try {
    const $ = cheerio.load(html);
    const href = $('link[rel~="stylesheet"][href]').map((_, el) => $(el).attr('href') ?? '').get()
      .find((h) => !/fonts\.googleapis|use\.typekit|fontawesome/i.test(h));
    if (!href) return '';
    const u = new URL(href, base);
    if (u.protocol !== 'https:') return '';
    const robots = await fetchRobots(ctx, u.toString());
    if (robots.text && !robotsAllows(robots.text, pathOf(u.toString()))) return '';
    const r = await safeFetch(u.toString(), { ...netPolicy(ctx.config), maxBytes: 600_000 });
    return r.status >= 200 && r.status < 300 && /css|text\/plain/i.test(r.headers['content-type'] ?? 'text/css') ? r.body.toString('utf8') : '';
  } catch { return ''; }
}

async function saveStyle(ctx: Ctx, id: string, url: string, tags: string[]): Promise<DiscoverStyle | null> {
  const style = await inspectStyle(ctx, url, tags).catch(() => null);
  if (style) await ctx.db.query(`UPDATE "references" SET analysis = jsonb_set(coalesce(analysis, '{}'::jsonb), '{style}', $2::jsonb) WHERE id=$1`, [id, JSON.stringify(style)]);
  return style;
}

/**
 * Writes style notes for live link-outs that have none yet, a few at a time, until none are left or the
 * limit is reached. It never changes a card's preview or status, so a slow site cannot get a card hidden.
 */
export async function fillStyleNotes(ctx: Ctx, opts: { max?: number; concurrency?: number } = {}) {
  const max = opts.max ?? 5000, conc = Math.min(Math.max(opts.concurrency ?? 4, 1), 8);
  let done = 0;
  while (done < max) {
    const rows = await many(ctx.db, `SELECT id, url, tags FROM "references" WHERE status = 'approved' AND 'link-out' = ANY(tags)
        AND url ~* '^https?://' AND (NOT (coalesce(analysis, '{}'::jsonb) ? 'style') OR coalesce((analysis->'style'->>'v')::int, 1) < $2
          OR (analysis->'style'->>'note' LIKE '%could not be read%' AND (analysis->'style'->>'checked_at')::timestamptz < now() - interval '1 day'))
        ORDER BY created_at DESC LIMIT $1`, [Math.min(conc * 6, max - done), STYLE_VERSION]);
    if (!rows.length) break;
    for (let i = 0; i < rows.length; i += conc) {
      await Promise.all((rows.slice(i, i + conc) as any[]).map((r) => saveStyle(ctx, r.id, r.url, r.tags ?? [])));
    }
    done += rows.length;
  }
  return done;
}

async function savePreview(ctx: Ctx, id: string, url: string): Promise<LinkPreview> {
  const preview = await inspectLinkOut(ctx, url).catch((e) => ({ image: null, embed: codepenEmbed(url), frameable: false, note: e instanceof Error ? e.message.slice(0, 200) : 'Not checked' }));
  await ctx.db.query(`UPDATE "references" SET analysis = jsonb_set(analysis, '{link_preview}', $2::jsonb), updated_at=now() WHERE id=$1`, [id, JSON.stringify(preview)]);
  return preview;
}

/** Checks the original again, for one link-out or for the ones not yet checked (a few at a time). */
export async function refreshLinkPreviews(ctx: Ctx, id?: string) {
  if (!canSeeUnapproved(ctx.actor)) throw new DilError('forbidden', 'Only curators can check previews', 403);
  const p: unknown[] = [];
  const w = [visibleSql('r', ctx.actor, p, true), `r.url ~* '^https?://'`, `coalesce(pr.reconstruction_status, 'reference_only') = 'reference_only'`,
    `coalesce(pr.permission_status, 'unknown') NOT IN ('public_licence','granted','owned')`];
  if (id) { p.push(id); w.push(`r.id = $${p.length}`); } else w.push(`NOT (r.analysis ? 'link_preview')`);
  const rows = await many(ctx.db, `SELECT r.id, r.url FROM "references" r LEFT JOIN provenance_records pr ON pr.owner_type='reference' AND pr.owner_id=r.id
     WHERE ${w.join(' AND ')} ORDER BY r.created_at DESC LIMIT 12`, p);
  if (id && !rows.length) throw notFound('Link', id);
  const out: { id: string; preview: LinkPreview }[] = [];
  for (const r of rows as any[]) out.push({ id: r.id, preview: await savePreview(ctx, r.id, r.url) });
  await audit(ctx.db, ctx.actor, 'discover.preview_checked', 'reference', id ?? 'batch', { checked: out.length });
  return { checked: out, note: 'Only the share image address and the frame rule are kept; nothing from the page is stored.' };
}

function createReference(ctx: Ctx, v: z.infer<typeof linkOutInput>, site: string) {
  return createManualReference(ctx, {
    title: v.name, url: v.url, summary: v.description, tags: [...new Set(['link-out', ...v.tags])],
    rights: {
      source_url: v.url, original_author: v.author, licence: 'No open licence found', permission_status: 'not_granted',
      attribution: `${v.name}${v.author ? ` by ${v.author}` : ''} on ${site}.${v.found_on ? ` Found on ${v.found_on.name} (${v.found_on.url}).` : ''} Link only; nothing is copied or hosted here.`,
      restrictions: ['Link only: no code, text, pictures, previews or assets are copied or hosted.'],
    },
  });
}

// ---------------------------------------------------------------- gallery picks

/** Our own one-line note for a featured site, built only from the gallery's genre names. */
export function describePick(g: Gallery, pick: GalleryPick): string {
  const names = pick.genres.map((x) => GENRE_NAMES[x] ?? x.replace(/-/g, ' '));
  if (!names.length) return `A website featured on ${g.name}. Open it to see the design on its own site.`;
  return `A website featured on ${g.name}, filed under ${names.join(', ')}. Open it to see the design on its own site.`;
}

const urlKey = (u: string) => u.trim().toLowerCase().replace(/^https?:\/\/(www\.)?/, '').replace(/\/+$/, '');

/**
 * Adds every site a gallery features as its own link-out card, credited to the gallery (with a link to its
 * review page where it has one), and approves it at once: the owner asked on 18 December 2026 for Discover
 * reference cards to go live without a review step, since they hold only a name, a link and a credit.
 * A site already in the library (same address) is not added twice; one of this gallery's cards still
 * waiting for review is approved. Previews are not checked here; "Check previews" (or the start-up fill) does that.
 */
export async function addGalleryPicks(ctx: Ctx, key: string, opts: { approve?: boolean } = {}) {
  requireRole(ctx.actor, 'curator');
  const approve = opts.approve !== false;
  const g = GALLERIES[key];
  if (!g) throw notFound('Gallery', key);
  // Archived and rejected cards count as present, so a card the premium filter hid is not added back.
  // Only Discover cards count: a library reference with the same address is a different kind of entry.
  const rows = await many(ctx.db, `SELECT url FROM "references" WHERE url IS NOT NULL AND 'link-out' = ANY(tags)`);
  const have = new Set(rows.map((r: any) => urlKey(r.url)));
  const created: string[] = [];
  const existing: string[] = [];
  const approved: string[] = [];
  const failed: { name: string; error: string }[] = [];
  // Oldest first, so the gallery's newest picks are the newest cards and lead the list.
  for (const pick of [...g.picks].reverse()) {
    const k = urlKey(pick.url);
    if (have.has(k)) { existing.push(pick.name); continue; }
    try {
      const made = await addLinkOut(ctx, {
        name: pick.name, url: pick.url, description: describePick(g, pick),
        tags: [...new Set([g.key, ...pick.genres])].slice(0, 12),
        ...(pick.review && g.reviewBase ? { found_on: { name: g.name, url: `${g.reviewBase}${pick.review}` } } : {}),
      }, { inspect: false });
      have.add(k);
      created.push(made.id);
      // Approve at once, so a card never sits in the review queue while the rest of the gallery is added.
      if (approve) {
        await review(ctx, 'reference', made.id, 'approve', 'Discover reference card: name, link and credit only');
        approved.push(made.id);
      }
    } catch (e) {
      failed.push({ name: pick.name, error: e instanceof Error ? e.message.slice(0, 200) : String(e) });
    }
  }
  if (approve) {
    const waiting = await many(ctx.db, `SELECT id FROM "references" WHERE status='pending_review' AND $1 = ANY(tags) AND 'link-out' = ANY(tags)`, [g.key]);
    for (const w of waiting as any[]) {
      try {
        await review(ctx, 'reference', w.id, 'approve', 'Discover reference card: name, link and credit only');
        approved.push(w.id);
      } catch (e) {
        failed.push({ name: w.id, error: e instanceof Error ? e.message.slice(0, 200) : String(e) });
      }
    }
  }
  await audit(ctx.db, ctx.actor, 'discover.gallery_added', 'system', g.key, { created: created.length, existing: existing.length, approved: approved.length, failed: failed.length });
  return { gallery: g.name, total: g.picks.length, created, existing, approved, failed };
}

/** Thrown when another server (say, the old one during a deploy) is adding gallery picks right now. */
export class GallerySyncBusy extends DilError {
  constructor() { super('conflict', 'Another update is adding Discover cards right now. Try again in a few minutes.', 409); }
}

const SYNC_LEASE = 'discover.gallery_sync_lease';
const LEASE_MINUTES = 20;

/**
 * Adds and approves the picks of every gallery we list. Safe to run on every start: it adds nothing twice.
 * A lease row in settings lets only one server add picks at a time; two at once (old and new during a
 * deploy) would both see a site as missing and add it twice. A lease left by a stopped server runs out.
 */
export async function syncGalleryPicks(ctx: Ctx) {
  const me = randomUUID();
  const got = await one<{ holder: string }>(ctx.db,
    `INSERT INTO settings (key, value, updated_at) VALUES ($1, $2::jsonb, now())
       ON CONFLICT (key) DO UPDATE SET value = EXCLUDED.value, updated_at = now()
       WHERE settings.updated_at < now() - make_interval(mins => $3)
     RETURNING value->>'holder' AS holder`, [SYNC_LEASE, JSON.stringify({ holder: me }), LEASE_MINUTES]);
  if (got?.holder !== me) throw new GallerySyncBusy();
  try {
    const out = [];
    for (const key of Object.keys(GALLERIES)) {
      await ctx.db.query(`UPDATE settings SET updated_at = now() WHERE key = $1 AND value->>'holder' = $2`, [SYNC_LEASE, me]);
      out.push(await addGalleryPicks(ctx, key));
    }
    return out;
  } finally {
    await ctx.db.query(`DELETE FROM settings WHERE key = $1 AND value->>'holder' = $2`, [SYNC_LEASE, me]);
  }
}

/** Fills in missing share images a few at a time, until none are left or the round limit is reached. */
export async function fillLinkPreviews(ctx: Ctx, rounds = 40) {
  let checked = 0;
  for (let i = 0; i < rounds; i++) {
    const r = await refreshLinkPreviews(ctx);
    checked += r.checked.length;
    if (!r.checked.length) break;
  }
  return checked;
}
