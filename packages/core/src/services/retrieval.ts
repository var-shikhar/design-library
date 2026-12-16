import { z } from 'zod';
import type { Ctx } from '../context.ts';
import { canSeeUnapproved, canSeeHiddenIn, inWorkspace, requireRole, visibleSql, LIBRARY } from '../context.ts';
import { one, many } from '../db/index.ts';
import { notFound, badRequest } from '../errors.ts';
import { slug } from '../domain/schemas.ts';
import { tokensToCss } from '../analysis/tokens.ts';
import type { TokenSet } from '../domain/schemas.ts';
import { htmlToReact } from '../export/react.ts';

/**
 * Progressive retrieval for agents and people. Search returns small Level 1 cards; a caller asks for
 * Level 2 (visuals and design summary) or Level 3 (measurements, constraints, states, accessibility,
 * recommendations) only for the items it needs. Media is always a link, never inlined.
 *
 * By default only approved, unrestricted items are returned. Curators may ask for unreviewed items,
 * which are then marked as such. Observed, inferred and recommended stay apart at every level.
 */

export const REFERENCE_TYPES = ['component', 'reference', 'pattern', 'interaction', 'anti_pattern', 'token_set', 'world'] as const;
type ItemType = typeof REFERENCE_TYPES[number];
const KNOWLEDGE_TYPES = new Set(['pattern', 'interaction', 'anti_pattern']);

const csv = (max: number) => z.preprocess((v) => (typeof v === 'string' ? v.split(',').map((s) => s.trim()).filter(Boolean) : v), z.array(slug).max(max));
const bool = z.preprocess((v) => (v === 'true' ? true : v === 'false' ? false : v), z.boolean());

export const searchInput = z.object({
  query: z.string().trim().max(500).optional(),
  reference_type: z.enum([...REFERENCE_TYPES, 'any']).default('any'),
  category: slug.optional(),
  design_world: slug.optional(),
  industry: slug.optional(),
  discipline: slug.optional(),
  interaction: slug.optional(),
  device: z.enum(['desktop', 'tablet', 'mobile']).optional(),
  tags: csv(10).optional(),
  min_quality: z.coerce.number().min(0).max(100).optional(),
  include_unapproved: bool.default(false),
  /** Components only: true keeps those with code you may copy. */
  has_code: bool.optional(),
  limit: z.coerce.number().int().min(1).max(200).default(10),
  offset: z.coerce.number().int().min(0).max(10_000).default(0),
  compact: bool.default(true),
  max_tokens: z.coerce.number().int().min(200).max(50_000).optional(),
}).strict();
export type SearchInput = z.input<typeof searchInput>;

export const detailLevel = z.coerce.number().int().min(1).max(3).default(1);

// ---------------------------------------------------------------- shared helpers

export function mediaUrl(ctx: Ctx, key: string | null | undefined): string | null {
  if (!key) return null;
  return `${ctx.config.publicBaseUrl}/media/${key.split('/').map(encodeURIComponent).join('/')}`;
}

/** A rough token count (four characters a token), used only to keep answers inside a budget. */
export const estimateTokens = (v: unknown) => Math.ceil(JSON.stringify(v).length / 4);

export const short = (s: string | null | undefined, n = 160) => {
  const t = (s ?? '').replace(/\s+/g, ' ').trim();
  return t.length <= n ? t : `${t.slice(0, n - 1).replace(/\s+\S*$/, '')}…`;
};

export function prune<T>(v: T): T {
  if (Array.isArray(v)) return v.map(prune).filter((x) => x !== undefined) as T;
  if (v && typeof v === 'object') {
    const out: Record<string, unknown> = {};
    for (const [k, x] of Object.entries(v)) {
      const p = prune(x);
      if (p === undefined || p === null || (Array.isArray(p) && !p.length) || (typeof p === 'object' && !Array.isArray(p) && !Object.keys(p as object).length)) continue;
      out[k] = p;
    }
    return out as T;
  }
  return v;
}

function typeOfId(id: string): ItemType | null {
  if (/^CMP-/i.test(id)) return 'component';
  if (/^REF-/i.test(id)) return 'reference';
  if (/^KNW-/i.test(id)) return 'pattern';
  if (/^TOK-/i.test(id)) return 'token_set';
  if (/^[a-z0-9]+(-[a-z0-9]+)*$/.test(id)) return 'world';
  return null;
}

/**
 * Whether the caller may see this item. The library's approved, unrestricted items are open to all;
 * anything else needs the caller's own workspace, and unapproved or restricted items need a curator there.
 * Items the caller may not see read as missing, so ids cannot be probed across workspaces.
 */
export function assertVisible(ctx: Ctx, row: { status?: string; restricted?: boolean; workspace_id?: string | null }, what: string, id: string) {
  const hidden = (row.status && row.status !== 'approved') || row.restricted;
  const ws = row.workspace_id ?? LIBRARY;
  if (!hidden && ws === LIBRARY) return;
  if (!inWorkspace(ctx.actor, ws)) throw notFound(what, id);
  if (hidden && !canSeeUnapproved(ctx.actor)) throw notFound(what, id);
}
/** Like assertVisible, as a yes or no, for lists that skip what the caller may not see. */
export function isVisible(ctx: Ctx, row: { status?: string; restricted?: boolean; workspace_id?: string | null }, allowUnapproved = true) {
  const hidden = (row.status && row.status !== 'approved') || row.restricted;
  const ws = row.workspace_id ?? LIBRARY;
  if (!hidden) return ws === LIBRARY || inWorkspace(ctx.actor, ws);
  if (['rejected', 'archived'].includes(row.status ?? '')) return false;
  return allowUnapproved && canSeeHiddenIn(ctx.actor, ws);
}

// ---------------------------------------------------------------- search

interface Candidate {
  type: ItemType; id: string; name: string; category: string | null; variation?: string | null;
  primary_world: string | null; worlds: string[]; industries: string[]; description: string;
  thumbnail_key: string | null; quality: number | null; responsive: boolean; completeness: number;
  text_rank: number; status: string; is_sample: boolean; has_code?: boolean;
  styling?: string | null; difficulty?: Difficulty; preview?: { layout?: string; background?: string } | null;
}

export type Difficulty = 'simple' | 'intermediate' | 'advanced';

/**
 * A rough guess at how much a component asks of whoever adapts it, from the size of its code and
 * whether it animates. It is an estimate for filtering, shown as one, never a measurement.
 */
export function estimateDifficulty(html: string | null | undefined): Difficulty | undefined {
  if (!html) return undefined;
  const len = html.length;
  const animated = /@keyframes|animation\s*:/i.test(html);
  const states = (html.match(/:(?:hover|focus|checked|active|before|after)\b/g) ?? []).length;
  if (len > 9000 || (animated && len > 4000) || states > 14) return 'advanced';
  if (len < 2600 && !animated && states <= 4) return 'simple';
  return 'intermediate';
}

interface Vocab { categories: Map<string, string>; worlds: Map<string, string>; industries: Map<string, string> }

async function vocabulary(ctx: Ctx): Promise<Vocab> {
  const terms = await many(ctx.db, `SELECT kind, slug, name FROM taxonomy_terms WHERE kind IN ('component_category','industry')`);
  const worlds = await many(ctx.db, 'SELECT slug, name FROM design_worlds');
  const m = (rows: any[]) => new Map(rows.map((r) => [r.slug as string, String(r.name).toLowerCase()]));
  return {
    categories: m(terms.filter((t) => t.kind === 'component_category')),
    industries: m(terms.filter((t) => t.kind === 'industry')),
    worlds: m(worlds),
  };
}

/** Which vocabulary terms a free-text query names, so ranking can prefer exact matches. */
function namedTerms(query: string, map: Map<string, string>): Set<string> {
  const q = ` ${query.toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim()} `;
  const out = new Set<string>();
  for (const [s, name] of map) {
    const forms = [s.replace(/-/g, ' '), name.replace(/[^a-z0-9]+/g, ' ').trim()];
    // "heroes", "cards", "footers": a trailing s or es still names the term.
    if (forms.some((f) => f && (q.includes(` ${f} `) || q.includes(` ${f}s `) || q.includes(` ${f}es `) || (f.endsWith('s') && q.includes(` ${f.slice(0, -1)} `))))) out.add(s);
  }
  return out;
}

async function candidates(ctx: Ctx, f: z.infer<typeof searchInput>, allowUnapproved: boolean): Promise<Candidate[]> {
  const types = f.reference_type === 'any' ? REFERENCE_TYPES.filter((t) => t !== 'token_set') : [f.reference_type];
  const out: Candidate[] = [];
  // Free text matches any of its words (stemmed), so a longer query widens the search and ranks
  // items that match more of it higher, instead of requiring every word.
  const words = (f.query ?? '').toLowerCase().match(/[a-z0-9]+/g) ?? [];
  const q = words.length ? words.join(' | ') : null;
  const raw = f.query?.trim() || null;

  if (types.includes('component')) {
    const p: unknown[] = [q, raw];
    const w: string[] = ['($1::text IS NULL OR $2::text IS NOT NULL)'];
    w.push(visibleSql('c', ctx.actor, p, allowUnapproved));
    const add = (sql: string, v: unknown) => { p.push(v); w.push(sql.replaceAll('?', `$${p.length}`)); };
    if (q) w.push(`(c.search @@ to_tsquery('english', $1) OR c.name ILIKE '%' || $2 || '%' OR c.category = lower($2))`);
    if (f.category) add('c.category = ?', f.category);
    if (f.design_world) add('(c.primary_world = ? OR ? = ANY(c.worlds))', f.design_world);
    if (f.industry) add('? = ANY(c.industries)', f.industry);
    if (f.discipline) add('? = ANY(c.disciplines)', f.discipline);
    if (f.interaction) add('? = ANY(c.interactions)', f.interaction);
    if (f.device) add('? = ANY(c.devices)', f.device);
    if (f.tags?.length) add('c.tags @> ?', f.tags);
    if (f.min_quality !== undefined) add('c.quality >= ?', f.min_quality);
    const hasCode = `(c.manifest->'implementation'->>'html' IS NOT NULL AND c.reconstruction_status IN (${[...CODE_OK].map((s) => `'${s}'`).join(',')}))`;
    if (f.has_code !== undefined) w.push(f.has_code ? hasCode : `NOT ${hasCode}`);
    const rows = await many(ctx.db,
      `SELECT ${hasCode} AS has_code, c.id, c.name, c.category, c.variation, c.primary_world, c.worlds, c.industries, c.description, c.thumbnail_key, c.quality,
              c.responsive, c.status, c.is_sample, c.devices, c.scores, c.analysis->'observed'->'responsive'->'viewports' AS viewports,
              c.manifest->'implementation'->>'styling' AS styling, c.manifest->'implementation'->'preview' AS preview,
              c.manifest->'implementation'->>'html' AS code,
              CASE WHEN $1::text IS NULL THEN 0 ELSE ts_rank_cd(c.search, to_tsquery('english', coalesce($1,''))) END AS text_rank
         FROM components c WHERE ${w.join(' AND ')} ORDER BY c.id LIMIT 500`, p);
    for (const r of rows) {
      out.push({
        type: 'component', id: r.id, name: r.name, category: r.category, variation: r.variation, primary_world: r.primary_world,
        worlds: r.worlds, industries: r.industries, description: r.description, thumbnail_key: r.thumbnail_key,
        quality: r.quality == null ? null : Number(r.quality), responsive: r.responsive || (Array.isArray(r.viewports) && r.viewports.length >= 2),
        completeness: Number(r.scores?.parts?.completeness ?? 0), text_rank: Number(r.text_rank), status: r.status, is_sample: r.is_sample,
        has_code: r.has_code === true,
        styling: r.has_code ? r.styling : null,
        difficulty: r.has_code ? estimateDifficulty(r.code) : undefined,
        preview: r.has_code && r.preview && typeof r.preview === 'object' ? r.preview : null,
      });
    }
  }

  if (types.includes('reference') && !f.category && !f.interaction && !f.device) {
    const p: unknown[] = [q, raw];
    const w: string[] = ['($1::text IS NULL OR $2::text IS NOT NULL)'];
    w.push(visibleSql('r', ctx.actor, p, allowUnapproved));
    const add = (sql: string, v: unknown) => { p.push(v); w.push(sql.replaceAll('?', `$${p.length}`)); };
    if (q) w.push(`(r.search @@ to_tsquery('english', $1) OR r.title ILIKE '%' || $2 || '%')`);
    if (f.design_world) add('(r.primary_world = ? OR ? = ANY(r.worlds))', f.design_world);
    if (f.industry) add('? = ANY(r.industries)', f.industry);
    if (f.discipline) add('? = ANY(r.disciplines)', f.discipline);
    if (f.tags?.length) add('r.tags @> ?', f.tags);
    if (f.min_quality !== undefined) add('r.quality >= ?', f.min_quality);
    const rows = await many(ctx.db,
      `SELECT r.id, r.title, r.primary_world, r.worlds, r.industries, r.summary, r.thumbnail_key, r.quality, r.status, r.is_sample,
              r.analysis->'observed'->'responsive' AS responsive,
              CASE WHEN $1::text IS NULL THEN 0 ELSE ts_rank_cd(r.search, to_tsquery('english', coalesce($1,''))) END AS text_rank
         FROM "references" r WHERE ${w.join(' AND ')} ORDER BY r.id LIMIT 500`, p);
    for (const r of rows) {
      const vps = r.responsive && typeof r.responsive === 'object' ? Object.keys(r.responsive).length : 0;
      out.push({
        type: 'reference', id: r.id, name: r.title, category: null, primary_world: r.primary_world, worlds: r.worlds, industries: r.industries,
        description: r.summary, thumbnail_key: r.thumbnail_key, quality: r.quality == null ? null : Number(r.quality), responsive: vps >= 2,
        completeness: r.thumbnail_key ? 50 : 0, text_rank: Number(r.text_rank), status: r.status, is_sample: r.is_sample,
      });
    }
  }

  const kinds = types.filter((t) => KNOWLEDGE_TYPES.has(t));
  if (kinds.length && !f.industry && !f.device && f.min_quality === undefined && !f.discipline) {
    const p: unknown[] = [q, raw, kinds];
    const w: string[] = ['k.kind = ANY($3)', '($1::text IS NULL OR $2::text IS NOT NULL)', allowUnapproved ? `k.status NOT IN ('rejected','archived')` : `k.status='approved'`];
    const add = (sql: string, v: unknown) => { p.push(v); w.push(sql.replaceAll('?', `$${p.length}`)); };
    if (q) w.push(`(k.search @@ to_tsquery('english', $1) OR k.name ILIKE '%' || $2 || '%')`);
    if (f.category) add('(k.category = ? OR k.slug = ?)', f.category);
    if (f.interaction) add(`(k.kind = 'interaction' AND (k.category = ? OR k.slug = ?))`, f.interaction);
    if (f.design_world) add('? = ANY(k.worlds)', f.design_world);
    if (f.tags?.length) add('k.tags @> ?', f.tags);
    const rows = await many(ctx.db,
      `SELECT k.id, k.kind, k.name, k.category, k.worlds, k.summary, k.status,
              CASE WHEN $1::text IS NULL THEN 0 ELSE ts_rank_cd(k.search, to_tsquery('english', coalesce($1,''))) END AS text_rank
         FROM knowledge_entries k WHERE ${w.join(' AND ')} ORDER BY k.id LIMIT 500`, p);
    for (const r of rows) {
      out.push({
        type: r.kind, id: r.id, name: r.name, category: r.category, primary_world: r.worlds[0] ?? null, worlds: r.worlds, industries: [],
        description: r.summary, thumbnail_key: null, quality: null, responsive: false, completeness: 100, text_rank: Number(r.text_rank),
        status: r.status, is_sample: false,
      });
    }
  }

  if (types.includes('world') && !f.category && !f.industry && !f.interaction && !f.device && !f.tags?.length && f.min_quality === undefined && !f.discipline) {
    const p: unknown[] = [words.length ? words : null];
    const w: string[] = [`($1::text[] IS NULL OR EXISTS (SELECT 1 FROM unnest($1::text[]) x WHERE length(x) > 2 AND (w.slug LIKE '%' || x || '%' OR lower(w.name) LIKE '%' || x || '%' OR lower(w.description) LIKE '%' || x || '%')))`];
    if (f.design_world) { p.push(f.design_world); w.push(`w.slug = $${p.length}`); }
    const rows = await many(ctx.db, `SELECT w.slug, w.name, w.description, w.typical_industries FROM design_worlds w WHERE ${w.join(' AND ')} ORDER BY w.slug`, p);
    for (const r of rows) {
      out.push({
        type: 'world', id: r.slug, name: r.name, category: null, primary_world: r.slug, worlds: [r.slug], industries: r.typical_industries ?? [],
        description: r.description, thumbnail_key: null, quality: null, responsive: false, completeness: 100,
        text_rank: words.length ? words.filter((x) => x.length > 2 && (r.slug.includes(x) || String(r.name).toLowerCase().includes(x))).length * 0.2 + 0.05 : 0,
        status: 'approved', is_sample: false,
      });
    }
  }

  if (types.includes('token_set')) {
    const rows = await many(ctx.db,
      `SELECT t.id, t.name, t.owner_type, t.owner_id, t.is_sample, t.workspace_id, coalesce(r.primary_world, c.primary_world) AS world,
              coalesce(r.status, c.status, 'approved') AS status, coalesce(r.restricted, c.restricted, false) AS restricted
         FROM token_sets t
         LEFT JOIN "references" r ON t.owner_type='reference' AND r.id = t.owner_id
         LEFT JOIN components c ON t.owner_type='component' AND c.id = t.owner_id
        WHERE ($1::text IS NULL OR t.name ILIKE '%' || $1 || '%') AND ($2::text IS NULL OR coalesce(r.primary_world, c.primary_world) = $2)
        ORDER BY t.id LIMIT 500`, [raw, f.design_world ?? null]);
    for (const r of rows) {
      if (!isVisible(ctx, r, allowUnapproved)) continue;
      out.push({
        type: 'token_set', id: r.id, name: r.name, category: null, primary_world: r.world, worlds: r.world ? [r.world] : [], industries: [],
        description: `Design tokens observed on ${r.owner_type ?? 'a source'} ${r.owner_id ?? ''}`.trim(), thumbnail_key: null, quality: null,
        responsive: false, completeness: 100, text_rank: 0, status: r.status, is_sample: r.is_sample,
      });
    }
  }
  return out;
}

/**
 * Finds design references. Ranking is deterministic: an exact category match first, then the design
 * world and industry the query names, text relevance, quality, responsive evidence, completeness and
 * finally the id, so the same query over the same library always returns the same order.
 */
export async function searchDesign(ctx: Ctx, input: unknown = {}) {
  const f = searchInput.parse(input);
  if (f.include_unapproved) requireRole(ctx.actor, 'curator');
  const v = await vocabulary(ctx);
  const named = f.query ? {
    categories: namedTerms(f.query, v.categories), worlds: namedTerms(f.query, v.worlds), industries: namedTerms(f.query, v.industries),
  } : { categories: new Set<string>(), worlds: new Set<string>(), industries: new Set<string>() };
  const wantCategory = new Set([...named.categories, ...(f.category ? [f.category] : [])]);
  const wantWorld = new Set([...named.worlds, ...(f.design_world ? [f.design_world] : [])]);
  const wantIndustry = new Set([...named.industries, ...(f.industry ? [f.industry] : [])]);

  const ranked = (await candidates(ctx, f, f.include_unapproved)).map((c) => {
    const keys = {
      category: c.category && wantCategory.has(c.category) ? 1 : 0,
      world: c.worlds.some((w) => wantWorld.has(w)) || (c.primary_world && wantWorld.has(c.primary_world)) ? 1 : 0,
      industry: c.industries.some((i) => wantIndustry.has(i)) ? 1 : 0,
      text: Math.round(c.text_rank * 1000) / 1000,
      quality: c.quality ?? 0,
      responsive: c.responsive ? 1 : 0,
      completeness: c.completeness,
    };
    // Weights halve at each step of the ranking order, so the number agrees with the order it explains.
    const relevance = Math.round(Math.min(1,
      0.5 * keys.category + 0.25 * keys.world + 0.125 * keys.industry + 0.0625 * Math.min(1, keys.text * 5)
      + 0.031 * (keys.quality / 100) + 0.016 * keys.responsive + 0.015 * (keys.completeness / 100)) * 1000) / 1000;
    const why = [
      keys.category && `category ${c.category}`, keys.world && 'design world', keys.industry && 'industry',
      keys.text > 0 && 'text match', c.quality != null && `quality ${c.quality}`, keys.responsive && 'measured at several widths',
    ].filter(Boolean) as string[];
    return { c, keys, relevance, why };
  });
  const order: (keyof typeof ranked[number]['keys'])[] = ['category', 'world', 'industry', 'text', 'quality', 'responsive', 'completeness'];
  ranked.sort((a, b) => {
    for (const k of order) if (a.keys[k] !== b.keys[k]) return b.keys[k] - a.keys[k];
    return a.c.id < b.c.id ? -1 : a.c.id > b.c.id ? 1 : 0;
  });

  // Never show a later card as more relevant than an earlier one.
  for (let i = 1; i < ranked.length; i++) ranked[i].relevance = Math.min(ranked[i].relevance, ranked[i - 1].relevance);
  const page = ranked.slice(f.offset, f.offset + f.limit);
  let items = page.map(({ c, relevance, why }) => prune({
    id: c.id,
    type: c.type,
    name: c.name,
    category: c.category,
    variation: c.variation,
    world: c.primary_world ?? c.worlds[0] ?? null,
    description: short(c.description, f.compact ? 140 : 280),
    thumbnail_url: mediaUrl(ctx, c.thumbnail_key),
    relevance,
    why: f.compact ? undefined : why,
    status: c.status !== 'approved' ? c.status : undefined,
    sample: c.is_sample || undefined,
    has_code: c.has_code || undefined,
    styling: c.styling ?? undefined,
    difficulty: c.difficulty,
    preview: c.preview ?? undefined,
  }));

  // Context control: drop the lowest-ranked cards until the answer fits the caller's budget.
  let truncated = false;
  if (f.max_tokens) {
    while (items.length > 1 && estimateTokens(items) + 60 > f.max_tokens) { items = items.slice(0, -1); truncated = true; }
  }
  const nextOffset = f.offset + items.length < ranked.length ? f.offset + items.length : null;
  // `items` stays even when empty, so callers can always read it.
  return { items, ...prune({
    level: 1,
    total: ranked.length,
    next_offset: nextOffset,
    truncated: truncated || undefined,
    approved_only: !f.include_unapproved,
    hint: f.compact ? undefined : 'Ask for detail_level 2 (visuals and design summary) or 3 (measurements and guidance) only for the items you will use.',
  }) };
}

// ---------------------------------------------------------------- one item at a chosen depth

async function mediaFor(ctx: Ctx, ownerType: string, id: string) {
  return many(ctx.db, `SELECT kind, path, media_type, storage_key, variant, size FROM artifacts WHERE owner_type=$1 AND owner_id=$2 ORDER BY kind, path`, [ownerType, id]);
}

function previewsOf(ctx: Ctx, media: any[], viewport?: string) {
  const out: Record<string, string> = {};
  for (const m of media) {
    if (m.kind !== 'preview') continue;
    const vp = m.variant ?? m.path.replace(/^preview-|\..*$/g, '');
    if (viewport && vp !== viewport) continue;
    out[vp] = mediaUrl(ctx, m.storage_key)!;
  }
  return out;
}

function statesOf(ctx: Ctx, media: any[]) {
  return media.filter((m) => m.kind === 'state').map((m) => ({ state: m.path.replace(/^state-|\..*$/g, ''), url: mediaUrl(ctx, m.storage_key) }));
}

async function provenanceShort(ctx: Ctx, ownerType: string, id: string) {
  const p = await one(ctx.db, `SELECT source_url, import_method, original_author, licence, permission_status, attribution, reconstruction_status, restrictions FROM provenance_records WHERE owner_type=$1 AND owner_id=$2`, [ownerType, id]);
  return p ?? null;
}

const pick = <T extends Record<string, any>>(o: T | null | undefined, keys: (keyof T)[]) =>
  (o ? Object.fromEntries(keys.filter((k) => o[k] !== undefined).map((k) => [k, o[k]])) : undefined);

interface ComponentView { viewport?: 'desktop' | 'tablet' | 'mobile'; include_behaviour?: boolean; include_guidance?: boolean; include_code?: boolean; code_format?: CodeFormat }

export const CODE_FORMATS = ['html', 'react', 'both'] as const;
export type CodeFormat = typeof CODE_FORMATS[number];

/** Statuses whose code may be handed out: reuse was authorised, or the code is our own. */
const CODE_OK = new Set(['original_authorised', 'independently_reconstructed', 'human_authored']);

async function componentAt(ctx: Ctx, id: string, level: number, view: ComponentView = {}) {
  const c = await one(ctx.db, 'SELECT * FROM components WHERE id=$1', [id]);
  if (!c) throw notFound('Component', id);
  assertVisible(ctx, c, 'Component', id);
  const a = c.analysis ?? {};
  const o = a.observed ?? null;
  const vp = view.viewport;
  const card = {
    id: c.id, type: 'component', name: c.name, category: c.category, variation: c.variation,
    world: c.primary_world ?? c.worlds?.[0] ?? null, description: short(c.description || a.summary, 280),
    thumbnail_url: mediaUrl(ctx, c.thumbnail_key), status: c.status, sample: c.is_sample || undefined,
    reconstruction_status: c.reconstruction_status, source_type: c.source_type,
  };
  if (level === 1) return prune({ level, ...card });
  const media = await mediaFor(ctx, 'component', id);
  const impl = c.manifest?.implementation ?? {};
  const code = CODE_OK.has(c.reconstruction_status) ? media.find((m: any) => m.kind === 'code') : undefined;
  const behaviour = view.include_behaviour === false ? undefined : {
    observed: o?.interactions, inferred: a.inferred?.interactions,
  };
  const two = {
    ...card,
    worlds: c.worlds, industries: c.industries, tags: c.tags, devices: c.devices,
    visuals: { previews: previewsOf(ctx, media, vp), states: level >= 3 ? statesOf(ctx, media) : undefined },
    summary: a.summary,
    observed: o && {
      typography: pick(o.typography, ['families', 'sizes_px', 'weights', 'scale_ratio']),
      colour: pick(o.colour, ['text', 'background', 'accent']),
      layout: o.layout && {
        display: o.layout.display, alignment: o.layout.alignment,
        columns: vp ? (o.layout.columns?.[vp] ?? null) : o.layout.columns,
      },
      responsive: o.responsive,
    },
    behaviour,
    inferred: a.inferred && { category: a.inferred.category, notes: a.inferred.notes },
    provenance: pick(await provenanceShort(ctx, 'component', id), ['source_url', 'licence', 'permission_status', 'attribution', 'reconstruction_status']),
    implementation: code && {
      available: true, styling: impl.styling, frameworks: impl.frameworks, requires: impl.requires, size_bytes: code.size ?? undefined,
      preview: impl.preview, difficulty: estimateDifficulty(impl.html),
      hint: level === 2 ? 'Ask for detail_level 3 to get the HTML.' : undefined,
    },
  };
  if (level === 2) return prune({ level, ...two });
  const rec = a.recommended ?? {};
  const guidance = view.include_guidance === false ? undefined : {
    structure: rec.structure, layout_rules: rec.layout_rules, responsive: rec.responsive, avoid: rec.avoid,
  };
  return prune({
    level,
    ...two,
    observed: o && {
      ...two.observed,
      measurements: {
        size: vp ? pick((o.layout?.size ?? {}) as Record<string, unknown>, [vp]) : o.layout?.size,
        spacing_px: o.spacing?.values_px, on_4px_grid: o.spacing?.on_4px_grid,
        radii_px: o.surfaces?.radii_px, shadows: o.surfaces?.shadows, borders: o.surfaces?.borders,
      },
      content: o.content,
      accessibility: { min_text_contrast: o.colour?.min_text_contrast, images: o.content?.images, images_with_alt: o.content?.images_with_alt },
    },
    recommended: guidance && { ...guidance, measurements: rec.measurements, accessibility: rec.accessibility },
    limitations: a.limitations,
    scores: c.scores && { total: c.scores.total, parts: c.scores.parts, method: c.scores.method },
    provenance: await provenanceShort(ctx, 'component', id),
    implementation: code && await implementationAt(ctx, c, impl, code, view, two.implementation),
    version: c.version,
  });
}

/** The code part of a level 3 component: HTML, React or both, as the caller asked. */
async function implementationAt(ctx: Ctx, c: any, impl: any, code: any, view: ComponentView, base: any) {
  const format = view.code_format ?? 'html';
  const html: string | undefined = view.include_code === false ? undefined
    : (impl.html ?? await ctx.storage.get(code.storage_key).then((b) => b.toString('utf8'), () => undefined));
  return {
    ...base, hint: undefined,
    html: format === 'react' ? undefined : html,
    react: html && format !== 'html' ? reactOf(c, impl, html, await provenanceShort(ctx, 'component', c.id)) : undefined,
    changes: c.manifest?.changes,
    preview_styles: await previewStyles(ctx, impl),
  };
}

function reactOf(c: any, impl: any, html: string, prov: any) {
  const credit = [`${c.name}, from the Agent Design Library.`, prov?.attribution, prov?.licence ? `Licence: ${prov.licence}.` : '']
    .filter(Boolean).join(' ').replace(/\.\./g, '.');
  const r = htmlToReact(html, { name: c.name, styling: impl.styling, credit });
  return { component_name: r.name, files: r.files, jsx: r.jsx, css: r.css, notes: r.notes };
}

/** Just a component's code, as React or HTML: what the portal's Copy buttons and agents that only want code ask for. */
export async function getComponentCode(ctx: Ctx, id: string, formatIn: unknown = 'react') {
  const format = z.enum(['html', 'react']).parse(formatIn ?? 'react');
  if (!/^CMP-/i.test(id)) throw badRequest('component_id should look like CMP-…');
  const c = await one(ctx.db, 'SELECT * FROM components WHERE id=$1', [id]);
  if (!c) throw notFound('Component', id);
  assertVisible(ctx, c, 'Component', id);
  const media = await mediaFor(ctx, 'component', id);
  const code = CODE_OK.has(c.reconstruction_status) ? media.find((m: any) => m.kind === 'code') : undefined;
  const impl = c.manifest?.implementation ?? {};
  const html: string | undefined = code ? (impl.html ?? await ctx.storage.get(code.storage_key).then((b) => b.toString('utf8'), () => undefined)) : undefined;
  if (!html) return { id, name: c.name, format, available: false };
  const prov = await provenanceShort(ctx, 'component', id);
  const provenance = pick(prov ?? {}, ['source_url', 'licence', 'attribution']);
  const base = { id, name: c.name, format, available: true, styling: impl.styling, requires: impl.requires, provenance };
  if (format === 'html') return prune({ ...base, html });
  return prune({ ...base, ...reactOf(c, impl, html, prov) });
}

/**
 * Whether the live preview can draw the component as designed: 'included' when its kit's stylesheet is
 * stored, 'missing' when it needs one that is not stored yet, and undefined when it carries its own styles.
 */
async function previewStyles(ctx: Ctx, impl: any): Promise<'included' | 'missing' | undefined> {
  const needsKit = typeof impl.stylesheet === 'string' || impl.styling === 'tailwind';
  if (!needsKit) return undefined;
  if (typeof impl.stylesheet !== 'string') return 'missing';
  const row = await one(ctx.db, 'SELECT 1 AS ok FROM shared_stylesheets WHERE key=$1', [impl.stylesheet]);
  return row ? 'included' : 'missing';
}

async function referenceAt(ctx: Ctx, id: string, level: number) {
  const r = await one(ctx.db, 'SELECT * FROM "references" WHERE id=$1', [id]);
  if (!r) throw notFound('Reference', id);
  assertVisible(ctx, r, 'Reference', id);
  const a = r.analysis ?? {};
  const o = a.observed ?? null;
  const card = {
    id: r.id, type: 'reference', name: r.title, world: r.primary_world ?? r.worlds?.[0] ?? null,
    description: short(r.summary, 280), thumbnail_url: mediaUrl(ctx, r.thumbnail_key), status: r.status,
    url: r.url, sample: r.is_sample || undefined,
  };
  if (level === 1) return prune({ level, ...card });
  const shots = await many(ctx.db,
    `SELECT p.id AS page_id, p.url, p.title, c.viewport, c.width, c.screenshot_key FROM captures c JOIN pages p ON p.id=c.page_id
      WHERE p.reference_id=$1 AND c.screenshot_key IS NOT NULL ORDER BY p.ordinal, c.width DESC`, [id]);
  const pages = new Map<string, { url: string; title: string; screenshots: Record<string, string> }>();
  for (const s of shots) {
    const pg: { url: string; title: string; screenshots: Record<string, string> } = pages.get(s.page_id) ?? { url: s.url, title: s.title, screenshots: {} };
    pg.screenshots[s.viewport] = mediaUrl(ctx, s.screenshot_key)!;
    pages.set(s.page_id, pg);
  }
  const comps = await many(ctx.db,
    `SELECT id, name, category, variation, thumbnail_key FROM components WHERE reference_id=$1 AND workspace_id=$2 AND status='approved' AND NOT restricted ORDER BY id`, [id, r.workspace_id ?? LIBRARY]);
  const two = {
    ...card,
    worlds: r.worlds, industries: r.industries, disciplines: r.disciplines, page_types: r.page_types, tags: r.tags,
    visuals: { pages: [...pages.values()].slice(0, level >= 3 ? 20 : 3) },
    // The full list of observed interactions is long, so it waits for level 3 or the interactions section.
    observed: o && { tokens: o.tokens, responsive: o.responsive, fonts: o.fonts },
    inferred: a.inferred && { classification: pick(a.inferred.classification ?? {}, ['worlds', 'industries', 'page_type', 'disciplines', 'mood']), interactions: a.inferred.interactions },
    components: comps.map((c) => prune({ id: c.id, name: c.name, category: c.category, variation: c.variation, thumbnail_url: mediaUrl(ctx, c.thumbnail_key) })),
    token_set_id: a.token_set_id,
    next: `For only some of it, ask /api/v1/references/${r.id}/overview for its sections, then /api/v1/sections?ids=… for the ones you need.`,
  };
  if (level === 2) return prune({ level, ...two });
  return prune({
    level,
    ...two,
    observed: o && { ...two.observed, interactions: o.interactions, accessibility: o.accessibility, signals: o.signals, segments: o.segments, content: o.content, limitations: o.limitations },
    inferred: a.inferred && { ...two.inferred, anti_patterns: a.inferred.anti_patterns, note: a.inferred.note },
    ai_review: a.ai_review,
    scores: r.scores && { total: r.scores.total, parts: r.scores.parts },
    provenance: await provenanceShort(ctx, 'reference', id),
    captured_at: r.captured_at,
  });
}

async function knowledgeAt(ctx: Ctx, id: string, level: number) {
  const k = await one(ctx.db, 'SELECT * FROM knowledge_entries WHERE id=$1', [id]);
  if (!k) throw notFound('Knowledge entry', id);
  assertVisible(ctx, k, 'Knowledge entry', id);
  const card = { id: k.id, type: k.kind, name: k.name, category: k.category, world: k.worlds?.[0] ?? null, description: short(k.summary, 280) };
  if (level === 1) return prune({ level, ...card });
  if (level === 2) return prune({ level, ...card, summary: k.summary, worlds: k.worlds, tags: k.tags, guidance: Object.fromEntries(Object.entries(k.guidance ?? {}).map(([key, val]) => [key, Array.isArray(val) ? val.slice(0, 3) : val])) });
  return prune({ level, ...card, summary: k.summary, worlds: k.worlds, tags: k.tags, guidance: k.guidance });
}

async function worldAt(ctx: Ctx, slugId: string, level: number) {
  const w = await one(ctx.db, 'SELECT * FROM design_worlds WHERE slug=$1', [slugId]);
  if (!w) throw notFound('Design world', slugId);
  const card = { id: w.slug, type: 'world', name: w.name, description: short(w.description, 280) };
  if (level === 1) return prune({ level, ...card });
  const two = { ...card, description: w.description, characteristics: w.characteristics, typical_industries: w.typical_industries, applications: w.applications };
  if (level === 2) return prune({ level, ...two });
  const ep: unknown[] = [w.slug];
  const examples = await many(ctx.db,
    `SELECT id, name, category, thumbnail_key FROM components c WHERE ${visibleSql('c', ctx.actor, ep, false)} AND (primary_world=$1 OR $1 = ANY(worlds))
      ORDER BY quality DESC NULLS LAST, id LIMIT 8`, ep);
  return prune({
    level, ...two, anti_patterns: w.anti_patterns,
    examples: examples.map((e) => prune({ id: e.id, name: e.name, category: e.category, thumbnail_url: mediaUrl(ctx, e.thumbnail_key) })),
  });
}

/** One design reference (a component, reference, pattern, interaction, anti-pattern, world or token set) at a chosen depth. */
export async function getDesignReference(ctx: Ctx, id: string, levelIn: unknown = 1) {
  const level = detailLevel.parse(levelIn);
  const t = typeOfId(id);
  if (!t) throw badRequest(`Not a library id: ${id}`);
  if (t === 'component') return componentAt(ctx, id, level);
  if (t === 'reference') return referenceAt(ctx, id, level);
  if (t === 'pattern') return knowledgeAt(ctx, id, level);
  if (t === 'token_set') return getDesignTokens(ctx, { reference_id: id, compact: level < 3 });
  return worldAt(ctx, id, level);
}

export const componentRefInput = z.object({
  component_id: z.string().min(1).max(40),
  viewport: z.enum(['desktop', 'tablet', 'mobile']).optional(),
  include_behaviour: bool.default(true),
  include_guidance: bool.default(true),
  include_code: bool.default(true),
  code_format: z.enum(CODE_FORMATS).default('html'),
  detail_level: z.coerce.number().int().min(2).max(3).default(3),
}).strict();

/** A component made for building from: its pictures, measurements and guidance, optionally for one width. */
export async function getComponentReference(ctx: Ctx, input: unknown) {
  const v = componentRefInput.parse(input);
  if (!/^CMP-/i.test(v.component_id)) throw badRequest('component_id should look like CMP-…');
  return componentAt(ctx, v.component_id, v.detail_level, v);
}

// ---------------------------------------------------------------- tokens

export const TOKEN_TYPES = ['colour', 'typography', 'spacing', 'radii', 'shadows', 'borders', 'motion', 'breakpoints', 'containers', 'all'] as const;
export const tokensInput = z.object({
  reference_id: z.string().min(1).max(40),
  token_type: z.preprocess((v) => (v === 'color' ? 'colour' : v), z.enum(TOKEN_TYPES)).default('all'),
  compact: bool.default(true),
}).strict();

/** Observed design tokens for a reference, component or token set. Compact answers keep the most used values. */
export async function getDesignTokens(ctx: Ctx, input: unknown) {
  const v = tokensInput.parse(input);
  const id = v.reference_id;
  let set: any = null;
  if (/^TOK-/i.test(id)) {
    set = await one(ctx.db, 'SELECT * FROM token_sets WHERE id=$1', [id]);
  } else if (/^REF-/i.test(id)) {
    const r = await one(ctx.db, 'SELECT id, status, restricted, workspace_id, analysis->>\'token_set_id\' AS tid FROM "references" WHERE id=$1', [id]);
    if (!r) throw notFound('Reference', id);
    assertVisible(ctx, r, 'Reference', id);
    set = await one(ctx.db, `SELECT * FROM token_sets WHERE id=$1 OR (owner_type='reference' AND owner_id=$2) ORDER BY (id=$1) DESC, created_at DESC LIMIT 1`, [r.tid, id]);
  } else if (/^CMP-/i.test(id)) {
    const c = await one(ctx.db, 'SELECT id, status, restricted, workspace_id FROM components WHERE id=$1', [id]);
    if (!c) throw notFound('Component', id);
    assertVisible(ctx, c, 'Component', id);
    set = await one(ctx.db, `SELECT t.*, ct.refs FROM component_tokens ct JOIN token_sets t ON t.id=ct.token_set_id WHERE ct.component_id=$1 LIMIT 1`, [id]);
  } else {
    throw badRequest('reference_id should be a REF-, CMP- or TOK- id');
  }
  if (!set) throw notFound('Token set for', id);
  if (/^TOK-/i.test(id) && set.owner_type && set.owner_id) {
    const owner = await one(ctx.db, `SELECT status, restricted, workspace_id FROM ${set.owner_type === 'component' ? 'components' : '"references"'} WHERE id=$1`, [set.owner_id]);
    if (owner) assertVisible(ctx, owner, 'Token set', id);
  }
  if (/^TOK-/i.test(id)) assertVisible(ctx, { workspace_id: set.workspace_id }, 'Token set', id);
  const t = set.tokens as TokenSet;
  const n = v.compact ? 8 : 100;
  const sections: Record<string, unknown> = {
    colour: (t.colour ?? []).slice(0, n).map((c) => (v.compact ? prune({ name: c.name, value: c.value, role: c.role }) : c)),
    typography: v.compact
      ? { families: (t.typography?.families ?? []).slice(0, 4).map((f) => prune({ name: f.name, role: f.role })), weights: t.typography?.weights, scale: (t.typography?.scale ?? []).slice(0, n).map((s) => `${s.name}: ${s.size}`) }
      : t.typography,
    spacing: (t.spacing ?? []).slice(0, n).map((s) => (v.compact ? `${s.name}: ${s.value}` : s)),
    radii: (t.radii ?? []).slice(0, n).map((s) => (v.compact ? `${s.name}: ${s.value}` : s)),
    shadows: (t.shadows ?? []).slice(0, v.compact ? 3 : 100),
    borders: (t.borders ?? []).slice(0, v.compact ? 4 : 100),
    motion: t.motion,
    breakpoints: (t.breakpoints ?? []).map((b) => (v.compact ? `${b.name}: ${b.query}` : b)),
    containers: t.containers,
  };
  const chosen = v.token_type === 'all' ? sections : { [v.token_type]: sections[v.token_type] };
  return prune({
    token_set_id: set.id,
    for: { type: set.owner_type, id: set.owner_id },
    observed: set.observed,
    note: set.observed ? 'Values were measured on the source; roles such as accent or body are inferred from how often they are used.' : undefined,
    tokens: chosen,
    component_refs: set.refs,
    css: !v.compact && v.token_type === 'all' ? tokensToCss(t) : undefined,
    sample: set.is_sample || undefined,
  });
}

// ---------------------------------------------------------------- related

export const RELATIONSHIP_TYPES = ['extracted_from', 'same_source', 'variation_of', 'alternative', 'similar', 'same_world', 'uses_pattern', 'uses_interaction', 'uses_tokens', 'related', 'any'] as const;
export const relatedInput = z.object({
  reference_id: z.string().min(1).max(40),
  relationship_type: z.enum(RELATIONSHIP_TYPES).default('any'),
  limit: z.coerce.number().int().min(1).max(50).default(10),
}).strict();

const ownerTable: Record<string, string> = { reference: '"references"', component: 'components', knowledge: 'knowledge_entries', token_set: 'token_sets' };

/** Items linked to one item, curator links first, each as a small card. Hidden items are left out. */
export async function getRelatedReferences(ctx: Ctx, input: unknown) {
  const v = relatedInput.parse(input);
  const t = typeOfId(v.reference_id);
  if (!t) throw badRequest(`Not a library id: ${v.reference_id}`);
  if (t === 'world') {
    // A world's related items are the approved components and references filed under it.
    return searchDesign(ctx, { design_world: v.reference_id, limit: v.limit, reference_type: 'any' });
  }
  const ownerType = t === 'pattern' ? 'knowledge' : t;
  // Make sure the starting item itself is visible.
  await getDesignReference(ctx, v.reference_id, 1);
  const rels = await many(ctx.db,
    `SELECT relation, origin, note,
            CASE WHEN from_type=$1 AND from_id=$2 THEN to_type ELSE from_type END AS other_type,
            CASE WHEN from_type=$1 AND from_id=$2 THEN to_id ELSE from_id END AS other_id,
            CASE WHEN from_type=$1 AND from_id=$2 THEN 'out' ELSE 'in' END AS direction
       FROM relations
      WHERE ((from_type=$1 AND from_id=$2) OR (to_type=$1 AND to_id=$2)) AND ($3::text = 'any' OR relation = $3::text)
      ORDER BY (origin='curator') DESC, relation, other_id`, [ownerType, v.reference_id, v.relationship_type]);
  const items: unknown[] = [];
  for (const r of rels) {
    if (items.length >= v.limit) break;
    const row = await one(ctx.db, `SELECT * FROM ${ownerTable[r.other_type]} WHERE id=$1`, [r.other_id]);
    if (!row) continue;
    if (!isVisible(ctx, row)) continue;
    items.push(prune({
      id: row.id, type: r.other_type === 'knowledge' ? row.kind : r.other_type, name: row.name ?? row.title, category: row.category,
      variation: row.variation, thumbnail_url: mediaUrl(ctx, row.thumbnail_key), relation: r.relation,
      direction: r.direction, origin: r.origin, note: r.note || undefined, status: row.status !== 'approved' ? row.status : undefined,
    }));
  }
  return { reference_id: v.reference_id, relationship_type: v.relationship_type, items };
}
