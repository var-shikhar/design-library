import type { Ctx } from '../context.ts';
import { many, one } from '../db/index.ts';
import { review } from './curation.ts';
import { LAPA_POSITION } from '../recreate/galleryPositions.ts';

/**
 * The premium filter for Discover, as a dry run: it sorts the live link-out cards into keep and would-hide,
 * with a reason for each, and changes nothing. It judges only by what we already store (the preview check,
 * the address, the tags and where the gallery listed the site), because our browser cannot show 3D or
 * WebGL pages. A card is never hidden for being 3D. Hiding, when the owner agrees, archives a card; it is not deleted.
 */

export type HideReason = 'dead' | 'old' | 'builder' | 'taken_over';

export interface QualityInput {
  url: string;
  tags: string[];
  /** The stored link_preview, or null when the page has not been checked yet. */
  preview: { image?: string | null; note?: string | null; checked_at?: string } | null;
}

export interface QualityVerdict {
  verdict: 'keep' | 'hide';
  reason: HideReason | null;
  /** One short line, in plain words, for the owner. */
  why: string;
  checked: boolean;
}

/** Free builder and hosting subdomains: a site that lives on one is usually a template or a personal page. */
const BUILDER_HOSTS = ['webflow.io', 'framer.website', 'framer.ai', 'framer.app', 'framer.media', 'vercel.app', 'netlify.app',
  'github.io', 'notion.site', 'carrd.co', 'wixsite.com', 'squarespace.com', 'myshopify.com', 'herokuapp.com', 'super.site',
  'webflow.com', 'readymag.website', 'cargo.site', 'format.com', 'glitch.me', 'pages.dev', 'surge.sh', 'tilda.ws', 'myportfolio.com'];

/**
 * Addresses whose site has been taken over or broken for good since we listed it, with what we saw. A card at
 * one of these is always hidden at start-up, even if it was hidden and restored before, because the link now
 * leads somewhere unsafe or empty. To bring a card back, remove its address here and restore it.
 */
export const TAKEN_OVER: Record<string, string> = {
  'marcoicecream.com': 'The address no longer shows the ice cream shop: on 26 Dec 2026 it showed a gambling page, and later a plain refusal.',
};

/** Lapa Ninja started listing sites in 2016; its long categories run newest first back to then. */
const GALLERY_START = 2016;
const NOW = 2026;
/** A pick further back than this share of a long category is likely older than about five years. */
const OLD_SHARE = 0.6;
const LONG_CATEGORY = 20;

const hostOf = (u: string) => { try { return new URL(u).hostname.toLowerCase().replace(/^www\./, ''); } catch { return ''; } };
export const positionKey = (u: string) => u.trim().toLowerCase().split(/[?#]/)[0]!.replace(/^https?:\/\/(www\.)?/, '').replace(/\/+$/, '');

export function judgeCard(c: QualityInput, positions: Record<string, [string, number, number]> = LAPA_POSITION): QualityVerdict {
  const checked = !!c.preview;
  const takenOver = TAKEN_OVER[hostOf(c.url)];
  if (takenOver) return { verdict: 'hide', reason: 'taken_over', why: takenOver, checked };
  const note = c.preview?.note ?? '';
  const status = /HTTP (\d{3})/.exec(note)?.[1];
  if (status && (status === '404' || status === '410' || status.startsWith('5'))) {
    return { verdict: 'hide', reason: 'dead', why: `The site answered HTTP ${status} when we checked it, so the link looks broken or the site has closed.`, checked };
  }
  if (/could not be read/i.test(note)) {
    return { verdict: 'hide', reason: 'dead', why: 'The site did not answer when we checked it; it may have closed.', checked };
  }
  const threeD = c.tags.some((t) => /^(3d|webgl|three-js)$/.test(t));
  if (threeD) return { verdict: 'keep', reason: null, why: 'A 3D site: kept, since our browser cannot judge 3D pages.', checked };
  // The owner's rule (18 Dec 2026): an older listing or a builder address hides a card only when the live
  // check also looks weak: the page answered but publishes no share image. Redesigned sites stay.
  const weak = checked && !note && !c.preview?.image;
  const host = hostOf(c.url);
  const builder = BUILDER_HOSTS.find((b) => host === b || host.endsWith(`.${b}`));
  const pos = positions[positionKey(c.url)];
  const old = pos && pos[2] >= LONG_CATEGORY && pos[1] / pos[2] > OLD_SHARE ? pos : null;
  if (builder && weak) {
    return { verdict: 'hide', reason: 'builder', why: `It lives on a free ${builder} address and publishes no share image, which usually means a template or a personal page.`, checked };
  }
  if (old && weak) {
    const [cat, page, pages] = old;
    const year = Math.round(NOW - (page / pages) * (NOW - GALLERY_START));
    return { verdict: 'hide', reason: 'old', why: `An older listing (page ${page} of ${pages} in Lapa Ninja's ${cat} list, roughly ${year}) whose site publishes no share image today.`, checked };
  }
  if ((builder || old) && !checked) return { verdict: 'keep', reason: null, why: 'Kept for now: an older listing or builder address, but the site has not been checked yet.', checked };
  if (builder || old) return { verdict: 'keep', reason: null, why: 'Kept: an older listing or builder address, but the live site still looks cared for.', checked };
  if (!checked) return { verdict: 'keep', reason: null, why: 'Kept: no warning signs, though the site has not been checked yet.', checked };
  if (status) return { verdict: 'keep', reason: null, why: `Kept: the site blocks automated checks (HTTP ${status}) but nothing shows it is closed.`, checked };
  if (/robots/i.test(note)) return { verdict: 'keep', reason: null, why: 'Kept: the site asks robots not to read it, so we only know it exists.', checked };
  if (c.preview?.image) return { verdict: 'keep', reason: null, why: 'Kept: the site is live and publishes its own share image.', checked };
  return { verdict: 'keep', reason: null, why: 'Kept: the site is live, though it publishes no share image.', checked };
}

/** Picks `n` items spread evenly through a list, so a sample is not just the newest cards. */
export function spread<T>(list: T[], n: number): T[] {
  if (list.length <= n) return list.slice();
  const out: T[] = [];
  for (let i = 0; i < n; i++) out.push(list[Math.floor((i * list.length) / n)]!);
  return out;
}

export interface DryRunCard { id: string; name: string; url: string; why: string; reason: HideReason | null }

/**
 * Runs the filter over every approved Discover link-out and reports what it would do. It writes nothing.
 * The same same-address rule as the public list applies, so the counts match what visitors see.
 */
async function liveLinkOuts(ctx: Ctx) {
  return many(ctx.db,
    `SELECT r.id, r.title, r.url, r.tags, r.analysis->'link_preview' AS link_preview
       FROM "references" r LEFT JOIN provenance_records pr ON pr.owner_type='reference' AND pr.owner_id=r.id
      WHERE r.status = 'approved' AND 'link-out' = ANY(r.tags) AND r.url ~* '^https?://'
        AND coalesce(pr.reconstruction_status, 'reference_only') = 'reference_only'
        AND coalesce(pr.permission_status, 'unknown') NOT IN ('public_licence','granted','owned')
        AND NOT EXISTS (SELECT 1 FROM "references" d WHERE d.url = r.url AND d.status = r.status
              AND 'link-out' = ANY(d.tags) AND (d.created_at, d.id) < (r.created_at, r.id))
      ORDER BY r.created_at DESC, r.id`);
}

function sortCards(rows: any[]) {
  const keep: DryRunCard[] = [];
  const hide: Record<HideReason, DryRunCard[]> = { dead: [], old: [], builder: [], taken_over: [] };
  let unchecked = 0;
  for (const r of rows as any[]) {
    const v = judgeCard({ url: r.url, tags: r.tags ?? [], preview: r.link_preview && typeof r.link_preview === 'object' ? r.link_preview : null });
    if (!v.checked) unchecked++;
    const card = { id: r.id, name: r.title, url: r.url, why: v.why, reason: v.reason };
    if (v.verdict === 'keep') keep.push(card); else hide[v.reason!].push(card);
  }
  return { keep, hide, unchecked };
}

export async function premiumDryRun(ctx: Ctx, opts: { sample?: number } = {}) {
  const n = Math.min(Math.max(opts.sample ?? 20, 1), 100);
  const rows = await liveLinkOuts(ctx);
  const { keep, hide, unchecked } = sortCards(rows as any[]);
  const hideCount = hide.dead.length + hide.old.length + hide.builder.length + hide.taken_over.length;
  // The hide sample takes from each reason in turn, so every kind of cut shows up.
  const pools = (Object.keys(hide) as HideReason[]).map((k) => spread(hide[k], n));
  const hideSample: DryRunCard[] = [];
  for (let i = 0; hideSample.length < Math.min(n, hideCount); i++) for (const p of pools) if (p[i] && hideSample.length < n) hideSample.push(p[i]!);
  return {
    dry_run: true,
    total: rows.length,
    keep: keep.length,
    hide: hideCount,
    hide_by_reason: { dead: hide.dead.length, old: hide.old.length, builder: hide.builder.length, taken_over: hide.taken_over.length },
    not_checked_yet: unchecked,
    kept_sample: spread(keep, n),
    hidden_sample: hideSample,
    last_run: (await one<{ value: unknown }>(ctx.db, `SELECT value FROM settings WHERE key = $1`, [LAST_RUN]))?.value ?? null,
    note: 'Nothing was changed by this check. Hiding archives a card, which can be restored; nothing is deleted.',
  };
}

const LAST_RUN = 'discover.premium_filter_last';

/**
 * Hides (archives) the cards the filter marks, as the owner agreed on 18 December 2026. A card is archived
 * by this filter at most once: one that was archived before and brought back stays, so a restore sticks.
 * Archived cards can be restored from the review screen; nothing is deleted.
 */
export async function applyPremiumFilter(ctx: Ctx) {
  const rows = await liveLinkOuts(ctx);
  const { keep, hide, unchecked } = sortCards(rows as any[]);
  const marked = [...hide.taken_over, ...hide.dead, ...hide.old, ...hide.builder];
  const before = marked.length ? new Set((await many(ctx.db,
    `SELECT DISTINCT target_id FROM review_events WHERE target_type = 'reference' AND to_status = 'archived' AND target_id = ANY($1)`,
    [marked.map((c) => c.id)])).map((r: any) => r.target_id)) : new Set<string>();
  const archived: Record<HideReason, number> = { dead: 0, old: 0, builder: 0, taken_over: 0 };
  let skipped = 0, failed = 0;
  for (const c of marked) {
    // A taken-over site is hidden again even after a restore: its link is no longer safe to show.
    if (before.has(c.id) && c.reason !== 'taken_over') { skipped++; continue; }
    try { await review(ctx, 'reference', c.id, 'archive', `Premium filter: ${c.why}`); archived[c.reason!]++; } catch { failed++; }
  }
  const result = { at: new Date().toISOString(), checked_cards: rows.length, archived, archived_total: archived.dead + archived.old + archived.builder + archived.taken_over,
    kept: keep.length, not_checked_yet: unchecked, skipped_restored: skipped, failed };
  await ctx.db.query(`INSERT INTO settings (key, value, updated_at) VALUES ($1, $2::jsonb, now())
     ON CONFLICT (key) DO UPDATE SET value = EXCLUDED.value, updated_at = now()`, [LAST_RUN, JSON.stringify(result)]);
  return result;
}
