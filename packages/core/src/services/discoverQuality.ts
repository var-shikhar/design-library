import type { Ctx } from '../context.ts';
import { many, one } from '../db/index.ts';
import { review } from './curation.ts';
import { LAPA_POSITION } from '../recreate/galleryPositions.ts';
import { PREMIUM_DEMOS, premiumCredit } from '../recreate/premiumDemos.ts';
import { PREMIUM_SITES } from '../recreate/premiumSites.ts';

/**
 * The premium filter for Discover, as a dry run: it sorts the live link-out cards into keep and would-hide,
 * with a reason for each, and changes nothing. It judges only by what we already store (the preview check,
 * the address, the tags and where the gallery listed the site), because our browser cannot show 3D or
 * WebGL pages. A card is never hidden for being 3D. Hiding, when the owner agrees, archives a card; it is not deleted.
 */

export type HideReason = 'dead' | 'old' | 'builder' | 'taken_over' | 'in_premium';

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

/**
 * Hosts that are never a site match for the in-Premium rule: social, video, code and design-community sites, and
 * free builder hosts, where one address holds many unrelated sites (a reel credit is not the site itself).
 */
const NOT_A_SITE = ['instagram.com', 'youtube.com', 'youtu.be', 'vimeo.com', 'tiktok.com', 'x.com', 'twitter.com', 'github.com', 'codepen.io',
  'dribbble.com', 'behance.net', 'webflow.io', 'framer.website', 'linkedin.com', 'facebook.com', 'pinterest.com', 'medium.com'];
const sharedHost = (h: string) => NOT_A_SITE.some((b) => h === b || h.endsWith(`.${b}`));

/**
 * Discover sites whose design is already in Premium, by host, with the Premium pieces that cover each: the credited
 * site of every Premium piece and every top site shown in Premium. A Discover card at one of these is a duplicate
 * of Premium, which shows the same site with its credit and link, so it is hidden from Discover at every start
 * (even after a restore). It derives from the Premium catalogue, so a new piece's source is hidden at the next start.
 */
export function premiumHosts(): Record<string, string[]> {
  const out: Record<string, string[]> = {};
  const add = (url: string | undefined, label: string) => {
    const h = url ? hostOf(url) : '';
    if (!h || sharedHost(h)) return;
    (out[h] ??= []).includes(label) || out[h]!.push(label);
  };
  for (const d of PREMIUM_DEMOS) add(premiumCredit(d).site?.url, `${d.title} (${d.key})`);
  for (const st of PREMIUM_SITES) add(st.url, `top site ${st.name}${st.piece ? `, with our piece ${st.piece}` : ''}`);
  return out;
}
let hostsCache: Record<string, string[]> | null = null;
/** premiumHosts(), worked out once per process (the Premium catalogue is code, so it only changes with a deploy). */
const PREMIUM_HOSTS = () => (hostsCache ??= premiumHosts());

/** Lapa Ninja started listing sites in 2016; its long categories run newest first back to then. */
const GALLERY_START = 2016;
const NOW = 2026;
/** A pick further back than this share of a long category is likely older than about five years. */
const OLD_SHARE = 0.6;
const LONG_CATEGORY = 20;

const hostOf = (u: string) => { try { return new URL(u).hostname.toLowerCase().replace(/^www\./, ''); } catch { return ''; } };
export const positionKey = (u: string) => u.trim().toLowerCase().split(/[?#]/)[0]!.replace(/^https?:\/\/(www\.)?/, '').replace(/\/+$/, '');

export function judgeCard(c: QualityInput, positions: Record<string, [string, number, number]> = LAPA_POSITION, inPremium: Record<string, string[]> = PREMIUM_HOSTS()): QualityVerdict {
  const checked = !!c.preview;
  const takenOver = TAKEN_OVER[hostOf(c.url)];
  if (takenOver) return { verdict: 'hide', reason: 'taken_over', why: takenOver, checked };
  const covered = inPremium[hostOf(c.url)];
  if (covered?.length) return { verdict: 'hide', reason: 'in_premium', why: `Already in Premium, which shows this site with its credit and link: ${covered.join('; ')}.`, checked };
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

/**
 * Discover cards that are not gallery link-outs (for example sites credited in a reel). The quality rules above were
 * written for link-outs only, so these cards are judged only on the two rules that apply to any card: a taken-over
 * address, and a site whose design is already in Premium.
 */
async function otherDiscoverCards(ctx: Ctx) {
  return many(ctx.db,
    `SELECT r.id, r.title, r.url, r.tags, r.analysis->'link_preview' AS link_preview
       FROM "references" r LEFT JOIN provenance_records pr ON pr.owner_type='reference' AND pr.owner_id=r.id
      WHERE r.status = 'approved' AND NOT ('link-out' = ANY(r.tags)) AND r.url ~* '^https?://'
        AND coalesce(pr.reconstruction_status, 'reference_only') = 'reference_only'
        AND coalesce(pr.permission_status, 'unknown') NOT IN ('public_licence','granted','owned')
      ORDER BY r.created_at DESC, r.id`);
}

/** Every live Discover card: link-outs judged on all rules, other cards only on taken_over and in_premium. */
async function allDiscoverCards(ctx: Ctx) {
  const [links, others] = await Promise.all([liveLinkOuts(ctx), otherDiscoverCards(ctx)]);
  return [...links, ...others.map((r: any) => ({ ...r, only_site_rules: true }))];
}

function sortCards(rows: any[]) {
  const keep: DryRunCard[] = [];
  const hide: Record<HideReason, DryRunCard[]> = { dead: [], old: [], builder: [], taken_over: [], in_premium: [] };
  let unchecked = 0;
  for (const r of rows as any[]) {
    let v = judgeCard({ url: r.url, tags: r.tags ?? [], preview: r.link_preview && typeof r.link_preview === 'object' ? r.link_preview : null });
    if (r.only_site_rules && v.verdict === 'hide' && v.reason !== 'taken_over' && v.reason !== 'in_premium') {
      v = { verdict: 'keep', reason: null, why: 'Kept: not a gallery link-out, so only the taken-over and already-in-Premium rules apply.', checked: v.checked };
    }
    if (!v.checked) unchecked++;
    const card = { id: r.id, name: r.title, url: r.url, why: v.why, reason: v.reason };
    if (v.verdict === 'keep') keep.push(card); else hide[v.reason!].push(card);
  }
  return { keep, hide, unchecked };
}

export async function premiumDryRun(ctx: Ctx, opts: { sample?: number } = {}) {
  const n = Math.min(Math.max(opts.sample ?? 20, 1), 100);
  const rows = await allDiscoverCards(ctx);
  const { keep, hide, unchecked } = sortCards(rows as any[]);
  const hideCount = hide.dead.length + hide.old.length + hide.builder.length + hide.taken_over.length + hide.in_premium.length;
  // The hide sample takes from each reason in turn, so every kind of cut shows up.
  const pools = (Object.keys(hide) as HideReason[]).map((k) => spread(hide[k], n));
  const hideSample: DryRunCard[] = [];
  for (let i = 0; hideSample.length < Math.min(n, hideCount); i++) for (const p of pools) if (p[i] && hideSample.length < n) hideSample.push(p[i]!);
  return {
    dry_run: true,
    total: rows.length,
    keep: keep.length,
    hide: hideCount,
    hide_by_reason: { dead: hide.dead.length, old: hide.old.length, builder: hide.builder.length, taken_over: hide.taken_over.length, in_premium: hide.in_premium.length },
    not_checked_yet: unchecked,
    kept_sample: spread(keep, n),
    hidden_sample: hideSample,
    last_run: (await one<{ value: unknown }>(ctx.db, `SELECT value FROM settings WHERE key = $1`, [LAST_RUN]))?.value ?? null,
    hidden_now: await hiddenNow(ctx),
    note: 'Nothing was changed by this check. Hiding archives a card, which can be restored; nothing is deleted.',
  };
}

const LAST_RUN = 'discover.premium_filter_last';

/**
 * Cards this filter hid that are still hidden now, per reason, with the names of the Premium duplicates. Read from
 * the archive notes the filter writes, so it counts every start, not only the last one.
 */
async function hiddenNow(ctx: Ctx) {
  const rows = await many(ctx.db,
    `SELECT DISTINCT ON (e.target_id) e.target_id AS id, r.title, r.url, e.note
       FROM review_events e JOIN "references" r ON r.id = e.target_id
      WHERE e.target_type = 'reference' AND e.to_status = 'archived' AND e.note LIKE 'Premium filter:%' AND r.status = 'archived'
      ORDER BY e.target_id, e.created_at DESC`);
  const by: Record<string, number> = {};
  const inPremium: { id: string; name: string; url: string }[] = [];
  for (const r of rows as any[]) {
    const reason = /Already in Premium/.test(r.note) ? 'in_premium' : 'other';
    by[reason] = (by[reason] ?? 0) + 1;
    if (reason === 'in_premium') inPremium.push({ id: r.id, name: r.title, url: r.url });
  }
  return { total: rows.length, by_reason: by, in_premium: inPremium };
}

/**
 * Hides (archives) the cards the filter marks, as the owner agreed on 18 December 2026. A card is archived
 * by this filter at most once: one that was archived before and brought back stays, so a restore sticks.
 * Archived cards can be restored from the review screen; nothing is deleted.
 */
export async function applyPremiumFilter(ctx: Ctx) {
  const rows = await allDiscoverCards(ctx);
  const { keep, hide, unchecked } = sortCards(rows as any[]);
  const marked = [...hide.taken_over, ...hide.in_premium, ...hide.dead, ...hide.old, ...hide.builder];
  const before = marked.length ? new Set((await many(ctx.db,
    `SELECT DISTINCT target_id FROM review_events WHERE target_type = 'reference' AND to_status = 'archived' AND target_id = ANY($1)`,
    [marked.map((c) => c.id)])).map((r: any) => r.target_id)) : new Set<string>();
  const archived: Record<HideReason, number> = { dead: 0, old: 0, builder: 0, taken_over: 0, in_premium: 0 };
  let skipped = 0, failed = 0;
  for (const c of marked) {
    // A taken-over site is hidden again even after a restore: its link is no longer safe to show. A site already
    // in Premium is hidden again too: Premium shows it with its credit and link, so the Discover card is a duplicate.
    if (before.has(c.id) && c.reason !== 'taken_over' && c.reason !== 'in_premium') { skipped++; continue; }
    try { await review(ctx, 'reference', c.id, 'archive', `Premium filter: ${c.why}`); archived[c.reason!]++; } catch { failed++; }
  }
  const result = { at: new Date().toISOString(), checked_cards: rows.length, archived, archived_total: archived.dead + archived.old + archived.builder + archived.taken_over + archived.in_premium,
    kept: keep.length, not_checked_yet: unchecked, skipped_restored: skipped, failed };
  await ctx.db.query(`INSERT INTO settings (key, value, updated_at) VALUES ($1, $2::jsonb, now())
     ON CONFLICT (key) DO UPDATE SET value = EXCLUDED.value, updated_at = now()`, [LAST_RUN, JSON.stringify(result)]);
  return result;
}
