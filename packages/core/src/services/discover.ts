import { z } from 'zod';
import type { Ctx } from '../context.ts';
import { audit, canSeeUnapproved, visibleSql } from '../context.ts';
import { many } from '../db/index.ts';
import { slug } from '../domain/schemas.ts';
import { createManualReference } from './curation.ts';
import * as cheerio from 'cheerio';
import { DilError, notFound } from '../errors.ts';
import { safeFetch, validateUrl } from '../security/net.ts';
import { netPolicy } from '../capture/factory.ts';
import { fetchRobots, pathOf } from '../adapters/url.ts';
import { robotsAllows } from '../adapters/robots.ts';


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
  limit: z.coerce.number().int().min(1).max(200).default(60),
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
  /** How the card can show the original, always loaded from the owner's own servers. */
  preview: LinkPreview;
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

const siteOf = (u: string) => { try { return new URL(u).hostname.replace(/^www\./, ''); } catch { return ''; } };

export async function listDiscover(ctx: Ctx, raw: unknown) {
  const f = discoverQuery.parse(raw ?? {});
  const unapproved = f.include_unapproved && canSeeUnapproved(ctx.actor);
  const p: unknown[] = [];
  const w = [visibleSql('r', ctx.actor, p, unapproved), `r.url ~* '^https?://'`,
    // Reference-only: nothing of the original was copied, and its rights do not allow reuse.
    `coalesce(pr.reconstruction_status, 'reference_only') = 'reference_only'`,
    `coalesce(pr.permission_status, 'unknown') NOT IN ('public_licence','granted','owned')`];
  if (f.query) { p.push(f.query); w.push(`(r.title ILIKE '%' || $${p.length} || '%' OR r.summary ILIKE '%' || $${p.length} || '%' OR pr.original_author ILIKE '%' || $${p.length} || '%')`); }
  if (f.tag) { p.push(f.tag); w.push(`$${p.length} = ANY(r.tags)`); }
  p.push(f.limit);
  const rows = await many(ctx.db,
    `SELECT r.id, r.title, r.url, r.summary, r.tags, r.status, r.analysis->>'summary' AS short, r.analysis->'link_preview' AS link_preview, pr.original_author, pr.attribution
       FROM "references" r LEFT JOIN provenance_records pr ON pr.owner_type='reference' AND pr.owner_id=r.id
      WHERE ${w.join(' AND ')} ORDER BY r.created_at DESC, r.id LIMIT $${p.length}`, p);
  const items: DiscoverCard[] = rows.map((r: any) => ({
    id: r.id, name: r.title, url: r.url, site: siteOf(r.url), author: r.original_author ?? null,
    description: String(r.short || r.summary || '').split('\n\n')[0]!.slice(0, 400),
    tags: r.tags ?? [], credit: r.attribution ?? null, preview: previewOf(r.link_preview, r.url),
    ...(r.status !== 'approved' ? { status: r.status } : {}),
  }));
  return { items, total: items.length, note: 'Link-outs only. Nothing on these cards is copied from the original; open the link to see it on its own site.' };
}

export const linkOutInput = z.object({
  name: z.string().trim().min(1).max(200),
  url: z.string().trim().url().max(2048).regex(/^https?:\/\//i, 'Give an http or https address'),
  author: z.string().trim().max(200).optional(),
  /** Written by the curator. Do not paste the original's own description. */
  description: z.string().trim().min(10).max(600),
  tags: z.array(slug).max(12).default([]),
}).strict();

/** A curator adds a link-out. It starts in the review queue like every other entry. */
export async function addLinkOut(ctx: Ctx, raw: unknown, opts: { inspect?: boolean } = {}) {
  const v = linkOutInput.parse(raw);
  const site = siteOf(v.url);
  const created: any = await createReference(ctx, v, site);
  if (opts.inspect !== false) created.preview = await savePreview(ctx, created.id, v.url);
  return created;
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
      attribution: `${v.name}${v.author ? ` by ${v.author}` : ''} on ${site}. Link only; nothing is copied or hosted here.`,
      restrictions: ['Link only: no code, text, pictures, previews or assets are copied or hosted.'],
    },
  });
}
