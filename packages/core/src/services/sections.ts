import { z } from 'zod';
import type { Ctx } from '../context.ts';
import { canSeeHiddenIn } from '../context.ts';
import { one, many } from '../db/index.ts';
import { notFound } from '../errors.ts';
import { slug } from '../domain/schemas.ts';
import type { TokenSet } from '../domain/schemas.ts';
import { assertVisible, estimateTokens, mediaUrl, prune, searchDesign, short } from './retrieval.ts';

/**
 * Parts first. An agent first gets a set of references, each with the lightest preview that works and a
 * list of its sections with their sizes. It then asks for only the sections it wants. A section is one
 * part of a page (a hero, a form, a footer: its id is the segment's SEG- id) or one group of the
 * reference's style (its colours, type, spacing and so on: REF-0001:colour). Sizes are estimated tokens
 * (four characters a token), so an agent can plan what to ask for before it asks.
 *
 * Observed and inferred stay apart inside every section, as they do everywhere else.
 */

export const STYLE_PARTS = ['colour', 'typography', 'spacing', 'shape', 'motion', 'layout', 'interactions', 'accessibility'] as const;
type StylePart = typeof STYLE_PARTS[number];
export const PREVIEW_FORMATS = ['outline', 'svg', 'html', 'image', 'none'] as const;
type PreviewFormat = typeof PREVIEW_FORMATS[number];
type Detail = 'brief' | 'full';
type Viewport = 'desktop' | 'tablet' | 'mobile';

/** Parts that repeat on every page. After the first page they are left out of the list (still fetchable by id). */
const CHROME = new Set(['header', 'navigation', 'footer']);
const THUMB_WIDTH = 480;

export const HOW_TO = 'Each reference is split into sections: its parts (SEG- ids) and its style groups (id <reference id>:<group>, e.g. REF-0001:colour). Ask GET /api/v1/sections?ids=<id>,<id> (MCP: get_sections) for only the ones you want. Numbers are estimated tokens.';

/**
 * Tokens a picture costs a vision model once it is opened: the model shrinks it to at most 1568 px on the
 * long side and about 1.15 megapixels, then counts about one token for every 750 pixels.
 */
export function imageTokens(w: number, h: number) {
  if (!w || !h) return 0;
  let s = Math.min(1, 1568 / Math.max(w, h));
  if (w * s * h * s > 1_150_000) s = Math.sqrt(1_150_000 / (w * h));
  return Math.ceil((w * s) * (h * s) / 750);
}

// ---------------------------------------------------------------- loading one reference

interface Seg { id: string; page_id: string; parent_id: string | null; ordinal: number; label: string; category: string; bbox: { x: number; y: number; w: number; h: number } | null; text_summary: string }
interface Comp { id: string; name: string; status: string; restricted: boolean; thumbnail_key: string | null; analysis: any; segment_id: string | null }
interface Page { id: string; url: string | null; title: string | null; n: number; height: number; screenshot_key?: string | null }

interface Loaded {
  ref: any;
  pages: Page[];
  pageOf: Map<string, Page>;
  segs: Seg[];
  segById: Map<string, Seg>;
  compBySeg: Map<string, Comp>;
  previews: Map<string, Partial<Record<Viewport, string>>>;
  tokens: TokenSet | null;
  rights?: string;
}

async function load(ctx: Ctx, idIn: string): Promise<Loaded> {
  const id = idIn.toUpperCase();
  const ref = await one(ctx.db, 'SELECT * FROM "references" WHERE id=$1', [id]);
  if (!ref) throw notFound('Reference', id);
  assertVisible(ctx, ref, 'Reference', id);
  const pageRows = await many(ctx.db,
    `SELECT p.id, p.url, p.title, (SELECT c.screenshot_key FROM captures c WHERE c.page_id=p.id AND c.viewport='desktop' LIMIT 1) AS screenshot_key
       FROM pages p WHERE p.reference_id=$1 ORDER BY p.ordinal, p.id`, [id]);
  const segRows: Seg[] = await many(ctx.db,
    `SELECT id, page_id, parent_id, ordinal, label, category, bbox, text_summary FROM segments
      WHERE reference_id=$1 AND status='active' ORDER BY ordinal, id`, [id]);
  const pages: Page[] = pageRows.map((p: any, i: number) => ({
    id: p.id, url: p.url, title: p.title, n: i + 1, screenshot_key: p.screenshot_key,
    height: Math.max(0, ...segRows.filter((s) => s.page_id === p.id && s.bbox).map((s) => s.bbox!.y + s.bbox!.h)),
  }));
  const pageOf = new Map(pages.map((p) => [p.id, p]));
  // Page order first, then top to bottom.
  const segs = [...segRows].sort((a, b) => (pageOf.get(a.page_id)?.n ?? 0) - (pageOf.get(b.page_id)?.n ?? 0)
    || (a.bbox?.y ?? 0) - (b.bbox?.y ?? 0) || a.ordinal - b.ordinal || (a.id < b.id ? -1 : 1));

  const seeUnapproved = canSeeHiddenIn(ctx.actor, ref.workspace_id);
  const comps: Comp[] = await many(ctx.db,
    `SELECT c.id, c.name, c.status, c.restricted, c.thumbnail_key, c.analysis, COALESCE(c.segment_id, s.id) AS segment_id
       FROM components c LEFT JOIN segments s ON s.component_id=c.id AND s.reference_id=c.reference_id
      WHERE c.reference_id=$1 ORDER BY c.id`, [id]);
  const compBySeg = new Map<string, Comp>();
  for (const c of comps) {
    if (!c.segment_id || compBySeg.has(c.segment_id)) continue;
    const shown = (c.status === 'approved' && !c.restricted) || (seeUnapproved && !['rejected', 'archived'].includes(c.status));
    if (shown) compBySeg.set(c.segment_id, c);
  }
  const previews = new Map<string, Partial<Record<Viewport, string>>>();
  const compIds = [...compBySeg.values()].map((c) => c.id);
  if (compIds.length) {
    const media = await many(ctx.db,
      `SELECT owner_id, path, variant, storage_key FROM artifacts WHERE owner_type='component' AND kind='preview' AND owner_id = ANY($1)`, [compIds]);
    for (const m of media) {
      const vp = (m.variant ?? String(m.path).replace(/^preview-|\..*$/g, '')) as Viewport;
      const entry = previews.get(m.owner_id) ?? {};
      entry[vp] = m.storage_key;
      previews.set(m.owner_id, entry);
    }
  }
  const set = await one(ctx.db,
    `SELECT tokens FROM token_sets WHERE id=$1 OR (owner_type='reference' AND owner_id=$2) ORDER BY (id=$1) DESC, created_at DESC LIMIT 1`,
    [ref.analysis?.token_set_id ?? null, id]);
  const prov = await one(ctx.db, `SELECT licence, permission_status, attribution FROM provenance_records WHERE owner_type='reference' AND owner_id=$1`, [id]);
  const rights = prov ? [prov.licence, prov.permission_status && `permission ${String(prov.permission_status).replace(/_/g, ' ')}`, prov.attribution && `credit ${prov.attribution}`].filter(Boolean).join('; ') : undefined;
  return { ref, pages, pageOf, segs, segById: new Map(segs.map((s) => [s.id, s])), compBySeg, previews, tokens: set?.tokens ?? null, rights: rights || undefined };
}

// ---------------------------------------------------------------- what a section holds

const partName = (s: Seg) => {
  const n = s.label.replace(/^[^:]+:\s*/, '').trim();
  return n && n.toLowerCase() !== s.category.replace(/-/g, ' ') && n.toLowerCase() !== s.label.toLowerCase().replace(/:.*$/, '') ? short(n, 48) : undefined;
};

function thumbSize(c: Comp, s: Seg) {
  const size = c.analysis?.observed?.layout?.size?.desktop ?? (s.bbox && { w: s.bbox.w, h: s.bbox.h });
  if (!size?.w || !size?.h) return null;
  return { w: THUMB_WIDTH, h: Math.round(size.h * THUMB_WIDTH / size.w) };
}

function segmentSection(ctx: Ctx, L: Loaded, s: Seg, detail: Detail, vp?: Viewport) {
  const page = L.pageOf.get(s.page_id);
  const comp = L.compBySeg.get(s.id);
  const base = {
    id: s.id, reference_id: L.ref.id, part: s.category, name: partName(s),
    page: page && L.pages.length > 1 ? { n: page.n, title: page.title ?? undefined } : undefined,
    size: s.bbox ? { w: s.bbox.w, h: s.bbox.h } : undefined,
    text: short(s.text_summary, detail === 'full' ? 600 : 240) || undefined,
  };
  if (!comp) {
    return prune({
      ...base,
      note: 'No reviewed component was built from this part, so only its place and text are known.',
      screenshot: detail === 'full' && page?.screenshot_key ? { url: mediaUrl(ctx, page.screenshot_key), box: s.bbox } : undefined,
    });
  }
  const a = comp.analysis ?? {};
  const o = a.observed ?? {};
  const t = thumbSize(comp, s);
  const want = vp ?? 'desktop';
  const observed = {
    type: o.typography && { families: o.typography.families, sizes_px: o.typography.sizes_px, weights: o.typography.weights },
    colour: o.colour && { text: o.colour.text, background: o.colour.background, accent: o.colour.accent },
    layout: o.layout && {
      display: o.layout.display, alignment: o.layout.alignment,
      columns: vp ? (o.layout.columns?.[vp] ?? undefined) : o.layout.columns,
      size: vp || detail === 'brief' ? o.layout.size?.[want] : o.layout.size,
    },
    spacing_px: o.spacing?.values_px, radii_px: o.surfaces?.radii_px, shadows: o.surfaces?.shadows || undefined, borders: o.surfaces?.borders,
  };
  if (detail === 'brief') {
    return prune({
      ...base, component: comp.id,
      image_url: mediaUrl(ctx, comp.thumbnail_key), image_tokens: t ? imageTokens(t.w, t.h) : undefined,
      observed,
    });
  }
  const p = L.previews.get(comp.id) ?? {};
  const sizes = o.layout?.size ?? {};
  const images = Object.fromEntries((vp ? [vp] : (['desktop', 'tablet', 'mobile'] as Viewport[]))
    .filter((v) => p[v]).map((v) => [v, prune({ url: mediaUrl(ctx, p[v]), tokens: sizes[v] ? imageTokens(sizes[v].w, sizes[v].h) : undefined })]));
  const rec = a.recommended ?? {};
  return prune({
    ...base, component: comp.id, status: comp.status !== 'approved' ? comp.status : undefined,
    images, thumbnail_url: mediaUrl(ctx, comp.thumbnail_key),
    observed: { ...observed, content: o.content, responsive: o.responsive?.changes, interactions: o.interactions, min_text_contrast: o.colour?.min_text_contrast },
    inferred: a.inferred && { category: a.inferred.category, interactions: a.inferred.interactions, notes: a.inferred.notes },
    recommended: { structure: rec.structure, layout_rules: rec.layout_rules, responsive: rec.responsive, measurements: rec.measurements, accessibility: rec.accessibility, avoid: rec.avoid },
    limitations: a.limitations,
  });
}

const list = <T>(v: T[] | undefined, n: number) => (v ?? []).slice(0, n);

/** One style group. Returns undefined when the reference has nothing for it. */
function styleSection(L: Loaded, part: StylePart, detail: Detail) {
  const t = L.tokens ?? ({} as TokenSet);
  const o = L.ref.analysis?.observed ?? {};
  const inf = L.ref.analysis?.inferred ?? {};
  const full = detail === 'full';
  const n = full ? 100 : 8;
  let body: Record<string, unknown> | undefined;
  switch (part) {
    case 'colour':
      body = (t.colour ?? []).length ? {
        observed: list(t.colour, n).map((c: any) => (full ? prune({ value: c.value, role: c.role, uses: c.count, name: c.name }) : `${c.value} ${c.role ?? ''}`.trim())),
        note: 'Values were measured; roles come from how often each value is used.',
      } : undefined;
      break;
    case 'typography': {
      const ty: any = t.typography ?? {};
      body = (ty.families?.length || ty.scale?.length) ? {
        observed: prune({
          families: list(ty.families, 6).map((f: any) => (f.role ? `${f.name} (${f.role})` : f.name)),
          weights: ty.weights,
          scale: full ? ty.scale : list(ty.scale, n).map((s: any) => `${s.name}: ${s.size}`),
          line_heights: full ? ty.line_heights : undefined,
        }),
      } : undefined;
      break;
    }
    case 'spacing':
      body = (t.spacing ?? []).length ? { observed: list(t.spacing, full ? 100 : 12).map((s: any) => (full ? s : s.value)) } : undefined;
      break;
    case 'shape': {
      const v = prune({ radii: list(t.radii, n).map((r: any) => (full ? r : r.value ?? r)), shadows: list(t.shadows, full ? 100 : 3), borders: list(t.borders, full ? 100 : 4) });
      body = Object.keys(v).length ? { observed: v } : undefined;
      break;
    }
    case 'motion': {
      const v = prune(t.motion ?? {});
      body = Object.keys(v as object).length ? { observed: v } : undefined;
      break;
    }
    case 'layout': {
      const v = prune({
        breakpoints: (t.breakpoints ?? []).map((b: any) => (full ? b : b.query ?? b.value ?? b)),
        containers: t.containers, grids: list((t as any).grids, full ? 100 : 5),
        responsive: full ? o.responsive : undefined,
      });
      body = Object.keys(v).length ? { observed: v } : undefined;
      break;
    }
    case 'interactions': {
      const seen: any[] = o.interactions?.observed ?? [];
      const supplied: any[] = o.interactions?.supplied ?? [];
      const inferred: any[] = Array.isArray(inf.interactions) ? inf.interactions : [];
      if (!seen.length && !supplied.length && !inferred.length) break;
      const counts: Record<string, number> = {};
      for (const i of seen) counts[i.type] = (counts[i.type] ?? 0) + 1;
      body = prune({
        observed: full ? seen : counts,
        supplied: full ? supplied : supplied.length || undefined,
        inferred: full ? inferred : list(inferred, 5).map((i: any) => (typeof i === 'string' ? i : short(i.detail ?? i.type ?? JSON.stringify(i), 80))),
        note: full ? undefined : 'Counts by kind. detail=full lists every one; a part asked with detail=full says what its own hover and focus change.',
      });
      break;
    }
    case 'accessibility': {
      const acc = o.accessibility;
      if (!acc) break;
      const checks: any[] = acc.checks ?? [];
      body = {
        observed: prune({
          score: acc.score,
          checks: full ? checks : checks.filter((c) => c.passed !== true).map((c) => `${c.id}: ${c.detail}`),
          passed: full ? undefined : checks.filter((c) => c.passed === true).length,
        }),
      };
      break;
    }
  }
  return body && prune({ id: `${L.ref.id}:${part}`, reference_id: L.ref.id, part, ...body });
}

// ---------------------------------------------------------------- previews

const look = (L: Loaded) => {
  const t = L.tokens;
  const colours = (t?.colour ?? []) as any[];
  const bg = colours.find((c) => c.role === 'background')?.value;
  const text = colours.find((c) => c.role === 'text')?.value;
  const accent = colours.find((c) => c.role === 'accent')?.value;
  const fams = ((t?.typography as any)?.families ?? []).slice(0, 3).map((f: any) => (f.role ? `${f.name} (${f.role})` : f.name));
  const first = L.pages[0];
  const bits = [
    [bg && `background ${bg}`, text && `text ${text}`, accent && `accent ${accent}`].filter(Boolean).join(', '),
    fams.length ? `type ${fams.join(', ')}` : '',
    first?.height ? `page 1 is 1440×${first.height}` : '',
    L.pages.length > 1 ? `${L.pages.length} pages` : '',
  ].filter(Boolean);
  return bits.join('; ') || undefined;
};

const topLevel = (L: Loaded, pageId: string) => {
  const onPage = L.segs.filter((s) => s.page_id === pageId);
  const ids = new Set(onPage.map((s) => s.id));
  return onPage.filter((s) => !s.parent_id || !ids.has(s.parent_id));
};

/** A box wireframe of page 1, scaled to 120 wide. Agents read it as text, so it is kept to rects and part names. */
function svgPreview(L: Loaded) {
  const pg = L.pages[0];
  if (!pg) return undefined;
  const k = 120 / 1440;
  const r = (v: number) => Math.round(v * k);
  const parts = topLevel(L, pg.id).filter((s) => s.bbox).map((s) =>
    `<rect x="${r(s.bbox!.x)}" y="${r(s.bbox!.y)}" width="${r(s.bbox!.w)}" height="${Math.max(1, r(s.bbox!.h))}"/><text y="${r(s.bbox!.y) + 4}">${s.category}</text>`);
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 ${Math.max(1, r(pg.height))}" fill="none" stroke="#999" font-size="4">${parts.join('')}</svg>`;
}

/** A markup skeleton of page 1: one element per part, its height and its opening words. */
function htmlPreview(L: Loaded) {
  const pg = L.pages[0];
  if (!pg) return undefined;
  const tag = (c: string) => (c === 'header' ? 'header' : c === 'footer' ? 'footer' : c === 'navigation' ? 'nav' : c === 'forms' ? 'form' : 'section');
  return topLevel(L, pg.id).map((s) => {
    const el = tag(s.category);
    const cls = ['header', 'footer', 'navigation', 'forms'].includes(s.category) ? '' : ` class="${s.category}"`;
    const words = short(partName(s) ?? '', 40);
    return `<${el}${cls} h="${s.bbox?.h ?? '?'}">${words}</${el}>`;
  }).join('');
}

function sectionList(ctx: Ctx, L: Loaded) {
  const seen = new Set<string>();
  const parts: Record<string, unknown>[] = [];
  for (const pg of L.pages) {
    for (const s of topLevel(L, pg.id)) {
      if (pg.n > 1 && CHROME.has(s.category) && seen.has(s.category)) continue;
      seen.add(s.category);
      parts.push(prune({
        id: s.id, part: s.category, name: partName(s), page: pg.n > 1 ? pg.n : undefined, h: s.bbox?.h,
        tokens: estimateTokens(segmentSection(ctx, L, s, 'brief')),
      }));
    }
  }
  // Style groups are keyed by name to keep the list short; each one's id is <reference id>:<name>.
  const style: Record<string, number> = {};
  for (const part of STYLE_PARTS) {
    const sec = styleSection(L, part, 'brief');
    if (sec) style[part] = estimateTokens(sec);
  }
  return { parts, style };
}

function overviewOf(ctx: Ctx, L: Loaded, format: PreviewFormat, matches?: string[]) {
  const r = L.ref;
  const { parts, style } = sectionList(ctx, L);
  const thumb = mediaUrl(ctx, r.thumbnail_key);
  // The two lists stay even when empty, so callers can always read them.
  return { ...head(ctx, L, r, format, thumb, matches), sections: parts, style };
}

function head(ctx: Ctx, L: Loaded, r: any, format: PreviewFormat, thumb: string | null, matches?: string[]) {
  return prune({
    id: r.id, name: r.title, world: r.primary_world ?? r.worlds?.[0] ?? null,
    about: short(r.summary, 100) || undefined,
    look: format === 'none' ? undefined : look(L),
    preview: format === 'svg' ? { svg: svgPreview(L) } : format === 'html' ? { html: htmlPreview(L) } : undefined,
    image: thumb && format !== 'none' ? { url: thumb, tokens: imageTokens(THUMB_WIDTH, 300) } : undefined,
    rights: L.rights,
    status: r.status !== 'approved' ? r.status : undefined,
    sample: r.is_sample || undefined,
    matches: matches?.length ? matches : undefined,
  });
}

// ---------------------------------------------------------------- reference set

const ids = (max: number) => z.preprocess((v) => (typeof v === 'string' ? v.split(',').map((s) => s.trim()).filter(Boolean) : v),
  z.array(z.string().regex(/^REF-\d+$/i, 'should look like REF-0001')).min(1).max(max));
const bool = z.preprocess((v) => (v === 'true' ? true : v === 'false' ? false : v), z.boolean());

export const previewInput = z.object({
  ids: ids(20).optional(),
  query: z.string().trim().max(500).optional(),
  category: slug.optional(),
  design_world: slug.optional(),
  industry: slug.optional(),
  include_unapproved: bool.default(false),
  limit: z.coerce.number().int().min(1).max(20).default(5),
  preview: z.enum(PREVIEW_FORMATS).default('outline'),
  max_tokens: z.coerce.number().int().min(200).max(50_000).optional(),
}).strict();

/**
 * A set of references, each with a light preview and the list of its sections. Name the references
 * with ids, or describe them (query, category, world, industry) and the best matches come back. When a
 * category is given, references whose parts match it come first, and those parts are named in matches.
 */
export async function previewReferences(ctx: Ctx, input: unknown = {}) {
  const v = previewInput.parse(input);
  let order: { id: string; matches?: string[] }[];
  if (v.ids) {
    order = [...new Set(v.ids.map((i) => i.toUpperCase()))].map((id) => ({ id }));
  } else {
    const filters = { query: v.query, design_world: v.design_world, industry: v.industry, include_unapproved: v.include_unapproved };
    const viaParts: { id: string; matches: string[] }[] = [];
    if (v.category || v.query) {
      const hits = await searchDesign(ctx, { ...filters, category: v.category, reference_type: 'component', limit: 50 });
      const compIds = hits.items.map((i: any) => i.id);
      if (compIds.length) {
        const rows = await many(ctx.db, `SELECT c.id, c.reference_id, COALESCE(c.segment_id, s.id) AS segment_id FROM components c
          LEFT JOIN segments s ON s.component_id=c.id WHERE c.id = ANY($1) AND c.reference_id IS NOT NULL`, [compIds]);
        const byId = new Map(rows.map((r: any) => [r.id, r]));
        for (const cid of compIds) {
          const row: any = byId.get(cid);
          if (!row) continue;
          let e = viaParts.find((x) => x.id === row.reference_id);
          if (!e) viaParts.push(e = { id: row.reference_id, matches: [] });
          if (row.segment_id && !e.matches.includes(row.segment_id)) e.matches.push(row.segment_id);
        }
      }
    }
    const refs = v.category ? { items: [] as any[] } : await searchDesign(ctx, { ...filters, reference_type: 'reference', limit: 20 });
    order = [...refs.items.map((i: any) => ({ id: i.id as string })), ...viaParts];
    const merged = new Map<string, { id: string; matches?: string[] }>();
    for (const o of order) {
      const prev = merged.get(o.id);
      merged.set(o.id, { id: o.id, matches: [...(prev?.matches ?? []), ...(o.matches ?? [])] });
    }
    order = [...merged.values()].slice(0, v.limit);
  }

  const items: unknown[] = [];
  const missing: { id: string; reason: string }[] = [];
  for (const o of order) {
    try {
      items.push(overviewOf(ctx, await load(ctx, o.id), v.preview, o.matches));
    } catch (e: any) {
      if (!v.ids || !['not_found', 'forbidden'].includes(e?.code)) throw e;
      missing.push({ id: o.id, reason: e.code === 'forbidden' ? 'not visible to you' : 'not found' });
    }
  }
  let kept = items;
  let truncated = false;
  if (v.max_tokens) {
    while (kept.length > 1 && estimateTokens(kept) + 80 > v.max_tokens) { kept = kept.slice(0, -1); truncated = true; }
  }
  return {
    how: HOW_TO,
    items: kept as any[],
    ...prune({
      left_out: truncated ? (items.slice(kept.length) as any[]).map((i) => i.id) : undefined,
      missing: missing.length ? missing : undefined,
    }),
  } as { how: string; items: any[]; left_out?: string[]; missing?: { id: string; reason: string }[] };
}

// ---------------------------------------------------------------- chosen sections

const SECTION_ID = /^(SEG-\d+|REF-\d+:[a-z]+)$/i;
export const sectionsInput = z.object({
  ids: z.preprocess((v) => (typeof v === 'string' ? v.split(',').map((s) => s.trim()).filter(Boolean) : v),
    z.array(z.string().regex(SECTION_ID, 'should look like SEG-0003 or REF-0001:colour')).min(1).max(30)),
  detail: z.enum(['brief', 'full']).default('brief'),
  viewport: z.enum(['desktop', 'tablet', 'mobile']).optional(),
  max_tokens: z.coerce.number().int().min(200).max(50_000).default(4000),
}).strict();

/**
 * Only the sections asked for, in the order asked, inside a token budget. A section that would go over
 * the budget is named in left_out with its size, so the caller can ask for it again or raise the budget.
 */
export async function getSections(ctx: Ctx, input: unknown) {
  const v = sectionsInput.parse(input);
  const cache = new Map<string, Loaded>();
  const loadRef = async (id: string) => {
    const key = id.toUpperCase();
    if (!cache.has(key)) cache.set(key, await load(ctx, key));
    return cache.get(key)!;
  };
  const sections: Record<string, unknown>[] = [];
  const leftOut: { id: string; tokens: number }[] = [];
  const missing: { id: string; reason: string }[] = [];
  const refsUsed = new Set<string>();
  let used = 0;
  const norm = (i: string) => { const [a, b] = i.split(':'); return b === undefined ? a.toUpperCase() : `${a.toUpperCase()}:${b.toLowerCase()}`; };
  for (const raw of [...new Set(v.ids.map(norm))]) {
    let sec: Record<string, unknown> | undefined;
    try {
      if (raw.startsWith('SEG-')) {
        const row = await one(ctx.db, `SELECT reference_id, status FROM segments WHERE id=$1`, [raw]);
        if (!row) { missing.push({ id: raw, reason: 'not found' }); continue; }
        // Load the reference first, so a hidden reference's parts read as missing.
        const L = await loadRef(row.reference_id);
        if (row.status !== 'active') { missing.push({ id: raw, reason: 'this part was re-cut; ask for the reference\'s sections again' }); continue; }
        const s = L.segById.get(raw)!;
        sec = segmentSection(ctx, L, s, v.detail, v.viewport);
      } else {
        const [refId, part] = raw.split(':');
        const name = part;
        if (!(STYLE_PARTS as readonly string[]).includes(name)) { missing.push({ id: raw, reason: `no such style part; use one of ${STYLE_PARTS.join(', ')}` }); continue; }
        const L = await loadRef(refId);
        sec = styleSection(L, name as StylePart, v.detail);
        if (!sec) { missing.push({ id: raw, reason: 'this reference has nothing recorded for it' }); continue; }
      }
    } catch (e: any) {
      if (!['not_found', 'forbidden'].includes(e?.code)) throw e;
      missing.push({ id: raw, reason: e.code === 'forbidden' ? 'not visible to you' : 'not found' });
      continue;
    }
    const size = estimateTokens(sec);
    if (used + size > v.max_tokens) { leftOut.push({ id: raw, tokens: size }); continue; }
    used += size;
    sections.push(sec);
    refsUsed.add(String(sec.reference_id));
  }
  const references = Object.fromEntries([...refsUsed].map((id) => {
    const L = cache.get(id)!;
    return [id, prune({ name: L.ref.title, rights: L.rights, sample: L.ref.is_sample || undefined })];
  }));
  return {
    sections,
    references,
    tokens: used,
    ...prune({ left_out: leftOut.length ? leftOut : undefined, missing: missing.length ? missing : undefined }),
  } as { sections: any[]; references: Record<string, any>; tokens: number; left_out?: { id: string; tokens: number }[]; missing?: { id: string; reason: string }[] };
}
