import type { Ctx } from '../context.ts';
import { audit } from '../context.ts';
import { one, many } from '../db/index.ts';
import { DilError } from '../errors.ts';
import type { Box, InspectedNode, InteractionEvidence, PageInspection } from '../capture/types.ts';
import { processImage } from '../capture/browser.ts';
import { nodeByPath, signature } from '../analysis/segment.ts';
import { buildBreakdown, componentBox, type Breakdown } from '../analysis/breakdown.ts';

/**
 * Turns the detected sections of an analysed reference into component references.
 *
 * Under the Agent Design Library brief a component is a visual reference, not code: a cropped
 * screenshot per viewport, a small thumbnail, a design breakdown (observed, inferred, recommended),
 * links to the reference's tokens and provenance, and relations to its siblings. Nothing from the
 * source is executed, and no source text, image or code is copied into the component's record.
 *
 * New components start as `pending_review`. A segment that already has a component is skipped, so a
 * curator's or an approved component is never rebuilt; only unreviewed components left without a
 * segment (after a re-capture) are cleared.
 */

export const COMPONENTS_JOB = 'components.build';
export const COMPONENT_DEFAULTS = { maxComponents: 8, minConfidence: 0.5, previewMaxWidth: 1600, previewMaxHeight: 2400, thumbWidth: 480 };

export interface BuildComponentsOptions {
  maxComponents?: number;
  minConfidence?: number;
  sourceType?: 'website' | 'upload' | 'repository' | 'manual' | 'agent';
  /** Build only these sections, whatever their confidence and the per-reference limit: a curator chose them. */
  segmentIds?: string[];
}

export interface BuildComponentsResult {
  reference_id: string;
  created: { id: string; category: string; variation: string | null; previews: string[] }[];
  skipped: { segment_id: string; reason: string }[];
  removed_stale: number;
  reference_thumbnail: string | null;
  limitations: string[];
}

const SOURCE_TYPES: Record<string, BuildComponentsOptions['sourceType']> = {
  url: 'website', bulk: 'website', sitemap: 'website', upload: 'upload', repository: 'repository', manual: 'manual', agent: 'agent',
};
export function sourceTypeFor(method: string | null | undefined): NonNullable<BuildComponentsOptions['sourceType']> {
  return (method && SOURCE_TYPES[method]) || 'website';
}

const CHROME = new Set(['header', 'footer', 'navigation']);
function repeatKey(category: string, nodes: InspectedNode[]) {
  return CHROME.has(category)
    ? `${category}|${nodes.map((n) => `${n.tag}.${[...n.classes].sort().join('.')}`).join('+')}`
    : `${category}|${nodes.map((n) => signature(n)).join('+')}`;
}
const uniq = <T,>(a: T[]) => [...new Set(a)];

function titleCase(slug: string) {
  const s = slug.replace(/-/g, ' ');
  return s.charAt(0).toUpperCase() + s.slice(1);
}

/**
 * A variation inside the category, only where the measurements say so plainly. Kept as a short slug
 * (split, centred, full-bleed, media-grid, stacked) so agents can filter on it; a curator can change it.
 */
export function inferVariation(category: string, b: Breakdown): { slug: string; evidence: string } | null {
  const desk = b.observed.layout.columns.desktop ?? Object.values(b.observed.layout.columns)[0];
  const width = b.observed.layout.size.desktop?.w;
  const images = b.observed.content.images;
  if (['hero', 'feature-section', 'call-to-action', 'content-sections', 'contact'].includes(category)) {
    if (desk === 2) return { slug: 'split', evidence: 'two columns side by side at desktop width' };
    if (b.observed.layout.alignment === 'centred' && (desk ?? 1) <= 1) return { slug: 'centred', evidence: 'single column with centred text' };
    if (width && width >= 1200 && images >= 1 && (desk ?? 1) <= 1) return { slug: 'full-bleed', evidence: `${width}px wide with an image` };
  }
  if (['galleries', 'product-listings', 'testimonials', 'pricing', 'feature-section', 'content-sections'].includes(category) && desk && desk >= 3) {
    return { slug: images >= desk ? 'media-grid' : `${desk}-column-grid`, evidence: `${desk} items per row at desktop width` };
  }
  if (desk === 1 && Object.values(b.observed.layout.columns).every((c) => c === 1) && b.observed.content.headings >= 2) {
    return { slug: 'stacked', evidence: 'one column at every measured width' };
  }
  return null;
}

/** Scores for a component: the reference's craft scores, adjusted by what this component shows on its own. */
export function componentScores(b: Breakdown, ref: { total?: number } | null, previews: number) {
  const evidence: string[] = [];
  let completeness = 0;
  const checks: [boolean, string][] = [
    [previews > 0, 'has screenshots'],
    [previews >= 2, 'screenshots at more than one width'],
    [b.observed.responsive.viewports.length >= 2, 'layout measured at more than one width'],
    [b.observed.typography.families.length > 0, 'type families known'],
    [b.observed.colour.text.length > 0, 'text colours known'],
    [b.observed.spacing.values_px.length > 0, 'spacing steps known'],
  ];
  for (const [ok, what] of checks) if (ok) { completeness++; evidence.push(what); }
  const completenessScore = Math.round((completeness / checks.length) * 100);
  let accessibility = 100;
  const c = b.observed.colour.min_text_contrast;
  if (c !== null && c < 4.5) accessibility -= c < 3 ? 40 : 20;
  if (b.observed.content.images > b.observed.content.images_with_alt) accessibility -= 15;
  const base = typeof ref?.total === 'number' ? ref.total : 50;
  const total = Math.round((base * 0.6 + completenessScore * 0.25 + accessibility * 0.15) * 100) / 100;
  return {
    artifact_type: 'component',
    total,
    parts: { reference_quality: base, completeness: completenessScore, accessibility },
    evidence,
    method: 'estimated',
    note: 'Scores only order the review queue; they never approve a component.',
  };
}

async function loadInspection(ctx: Ctx, referenceId: string, pageId: string): Promise<PageInspection | null> {
  const key = `references/${referenceId}/pages/${pageId}/inspection.json`;
  if (!(await ctx.storage.exists(key))) return null;
  return JSON.parse((await ctx.storage.get(key)).toString('utf8')) as PageInspection;
}

/** Removes a component that nobody has reviewed: its row, media, links and relations. */
export async function removeUnreviewed(ctx: Ctx, id: string) {
  const arts = await many(ctx.db, `SELECT storage_key FROM artifacts WHERE owner_type='component' AND owner_id=$1`, [id]);
  for (const a of arts) await ctx.storage.remove(a.storage_key).catch(() => {});
  await ctx.db.query(`DELETE FROM artifacts WHERE owner_type='component' AND owner_id=$1`, [id]);
  await ctx.db.query(`DELETE FROM relations WHERE (from_type='component' AND from_id=$1) OR (to_type='component' AND to_id=$1)`, [id]);
  await ctx.db.query(`DELETE FROM provenance_records WHERE owner_type='component' AND owner_id=$1`, [id]);
  await ctx.db.query('DELETE FROM components WHERE id=$1', [id]);
}

async function putComponentArtifact(ctx: Ctx, componentId: string, kind: string, path: string, data: Buffer, mediaType: string, variant: string | null) {
  const key = `components/${componentId}/${path}`;
  const r = await ctx.storage.put(key, data, mediaType);
  await ctx.db.query(
    `INSERT INTO artifacts (owner_type, owner_id, kind, path, media_type, storage_key, size, sha256, variant)
     VALUES ('component',$1,$2,$3,$4,$5,$6,$7,$8)
     ON CONFLICT (owner_type, owner_id, path) DO UPDATE SET kind=EXCLUDED.kind, media_type=EXCLUDED.media_type,
       storage_key=EXCLUDED.storage_key, size=EXCLUDED.size, sha256=EXCLUDED.sha256, variant=EXCLUDED.variant, created_at=now()`,
    [componentId, kind, path, mediaType, key, r.size, r.sha256, variant]);
  return key;
}

async function relate(ctx: Ctx, fromType: string, fromId: string, toType: string, toId: string, relation: string, note = '') {
  await ctx.db.query(
    `INSERT INTO relations (from_type, from_id, to_type, to_id, relation, origin, note) VALUES ($1,$2,$3,$4,$5,'auto',$6)
     ON CONFLICT (from_type, from_id, to_type, to_id, relation) DO NOTHING`,
    [fromType, fromId, toType, toId, relation, note]);
}

const ext = (mediaType: string) => (mediaType === 'image/webp' ? 'webp' : mediaType === 'image/png' ? 'png' : 'jpg');

export async function buildComponents(ctx: Ctx, referenceId: string, opts: BuildComponentsOptions = {}): Promise<BuildComponentsResult> {
  const max = opts.maxComponents ?? COMPONENT_DEFAULTS.maxComponents;
  const minConfidence = opts.minConfidence ?? COMPONENT_DEFAULTS.minConfidence;
  const ref = await one(ctx.db,
    `SELECT r.id, r.title, r.worlds, r.industries, r.disciplines, r.primary_world, r.is_sample, r.restricted, r.scores, r.status, i.method AS import_method
       FROM "references" r LEFT JOIN imports i ON i.id = r.import_id WHERE r.id=$1`, [referenceId]);
  if (!ref) throw new DilError('not_found', `Reference ${referenceId} was not found`, 404);
  const sourceType = opts.sourceType ?? sourceTypeFor(ref.import_method);
  const result: BuildComponentsResult = { reference_id: referenceId, created: [], skipped: [], removed_stale: 0, reference_thumbnail: null, limitations: [] };
  const limitations = new Set<string>();

  // Components left without a segment by a re-capture, and never reviewed, are replaced.
  const stale = await many(ctx.db, `SELECT id FROM components WHERE reference_id=$1 AND segment_id IS NULL AND status IN ('discovered','pending_review')`, [referenceId]);
  for (const s of stale) await removeUnreviewed(ctx, s.id);
  result.removed_stale = stale.length;

  const provenance = await one(ctx.db, `SELECT * FROM provenance_records WHERE owner_type='reference' AND owner_id=$1`, [referenceId]);
  const tokenSet = await one(ctx.db, `SELECT id FROM token_sets WHERE owner_type='reference' AND owner_id=$1 ORDER BY created_at DESC LIMIT 1`, [referenceId]);
  const pages = await many(ctx.db, 'SELECT id, ordinal, inspection FROM pages WHERE reference_id=$1 ORDER BY ordinal', [referenceId]);
  const pageOrder = new Map(pages.map((p: any) => [p.id, p.ordinal]));
  const segments = (await many(ctx.db,
    `SELECT id, page_id, label, category, dom_path, confidence, evidence, component_id FROM segments
      WHERE reference_id=$1 AND parent_id IS NULL AND status='active' ORDER BY ordinal`, [referenceId]))
    .sort((a: any, b: any) => (pageOrder.get(a.page_id) ?? 0) - (pageOrder.get(b.page_id) ?? 0));

  const inspections = new Map<string, PageInspection | null>();
  const shots = new Map<string, { viewport: string; key: string }[]>();
  const pngCache = new Map<string, Buffer>();
  const png = async (key: string) => {
    if (!pngCache.has(key)) pngCache.set(key, await ctx.storage.get(key));
    return pngCache.get(key)!;
  };
  for (const p of pages) {
    if (p.inspection?.screenshot_only || p.inspection?.document_only) { inspections.set(p.id, null); continue; }
    inspections.set(p.id, await loadInspection(ctx, referenceId, p.id));
    const caps = await many(ctx.db, `SELECT viewport, screenshot_key FROM captures WHERE page_id=$1 AND screenshot_key IS NOT NULL ORDER BY id`, [p.id]);
    shots.set(p.id, caps.map((c: any) => ({ viewport: c.viewport, key: c.screenshot_key })));
  }

  // The reference's own thumbnail: the top of its first page at the first viewport.
  const firstShot = pages.length ? shots.get(pages[0].id)?.[0] : undefined;
  if (firstShot) {
    try {
      const img = await processImage(await png(firstShot.key), { box: { x: 0, y: 0, w: 100000, h: 100000 }, maxWidth: COMPONENT_DEFAULTS.thumbWidth, maxHeight: 900 }, ctx.config.capture.chromiumPath);
      if (img) {
        const key = `references/${referenceId}/thumbnail.${ext(img.mediaType)}`;
        const r = await ctx.storage.put(key, img.data, img.mediaType);
        await ctx.db.query(
          `INSERT INTO artifacts (owner_type, owner_id, kind, path, media_type, storage_key, size, sha256, variant)
           VALUES ('reference',$1,'thumbnail',$2,$3,$4,$5,$6,NULL)
           ON CONFLICT (owner_type, owner_id, path) DO UPDATE SET media_type=EXCLUDED.media_type, storage_key=EXCLUDED.storage_key, size=EXCLUDED.size, sha256=EXCLUDED.sha256, created_at=now()`,
          [referenceId, `thumbnail.${ext(img.mediaType)}`, img.mediaType, key, r.size, r.sha256]);
        await ctx.db.query('UPDATE "references" SET thumbnail_key=$2 WHERE id=$1', [referenceId, key]);
        result.reference_thumbnail = key;
      }
    } catch (e) {
      limitations.add(`Thumbnails could not be made: ${e instanceof Error ? e.message.slice(0, 160) : String(e)}`);
    }
  } else if (pages.length) {
    limitations.add('No screenshots for this reference (static capture or upload without one), so components have no preview images.');
  }

  // Sections that already have a component count towards the limit and towards repeats.
  const seen = new Set<string>();
  const createdIds: string[] = [];
  let existing = 0;
  for (const seg of segments) {
    if (!seg.component_id) continue;
    existing++;
    const ins = inspections.get(seg.page_id);
    const nodes = ins ? String(seg.dom_path).split(',').map((p) => nodeByPath(ins.root, p)).filter((n): n is InspectedNode => !!n) : [];
    if (nodes.length) seen.add(repeatKey(seg.category, nodes));
  }
  const chosen = opts.segmentIds ? new Set(opts.segmentIds) : null;
  for (const seg of segments) {
    if (chosen && !chosen.has(seg.id)) continue;
    if (seg.component_id) { result.skipped.push({ segment_id: seg.id, reason: `already has component ${seg.component_id}` }); continue; }
    if (!chosen && Number(seg.confidence) < minConfidence) { result.skipped.push({ segment_id: seg.id, reason: `confidence ${seg.confidence} below ${minConfidence}` }); continue; }
    const ins = inspections.get(seg.page_id);
    if (!ins) { result.skipped.push({ segment_id: seg.id, reason: 'page has no inspected DOM' }); continue; }
    const paths: string[] = String(seg.dom_path).split(',').filter(Boolean);
    const nodes = paths.map((p) => nodeByPath(ins.root, p)).filter((n): n is InspectedNode => !!n);
    if (!nodes.length) { result.skipped.push({ segment_id: seg.id, reason: 'section not found in the snapshot' }); continue; }
    // The site's header, footer and navigation recur on every page with small changes (one more menu
    // item, a shorter footer): they are one component, keyed by element and class. Other sections
    // count as repeats only when their structure is the same.
    const dedupKey = repeatKey(seg.category, nodes);
    if (!chosen && seen.has(dedupKey)) { result.skipped.push({ segment_id: seg.id, reason: 'repeats a section already taken from another page' }); continue; }
    if (!chosen && existing + createdIds.length >= max) { result.skipped.push({ segment_id: seg.id, reason: `limit of ${max} components per reference reached` }); continue; }
    seen.add(dedupKey);

    const interactions: InteractionEvidence[] = ins.interactions.filter((i) => paths.some((p) => i.target === p || i.target.startsWith(p + '>')));
    const viewports = ins.viewports.map((v) => v.name).filter((vp) => !!componentBox(nodes, vp));
    const evidence = Array.isArray(seg.evidence?.signals) ? seg.evidence.signals.map((s: any) => s.signal) : [];
    const breakdown = buildBreakdown({
      nodes, category: seg.category, label: titleCase(seg.category), confidence: Number(seg.confidence), evidence,
      interactions, viewports, engine: ins.engine,
    });
    const variation = inferVariation(seg.category, breakdown);
    const observedTypes = uniq(breakdown.observed.interactions.map((i) => i.type));
    const devices = viewports.length ? uniq(viewports.map((v) => (/mobile|phone/.test(v) ? 'mobile' : /tablet/.test(v) ? 'tablet' : 'desktop'))) : ['desktop', 'tablet', 'mobile'];

    const row = await one(ctx.db,
      `INSERT INTO components (name, description, category, primary_world, worlds, industries, disciplines, interactions, devices,
         reference_id, segment_id, status, reconstruction_status, responsive, interactive, is_sample, restricted, analysis, variation, source_type)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,'pending_review','reference_only',$12,$13,$14,$15,$16,$17,$18) RETURNING id`,
      [`${titleCase(seg.category)}${variation ? ` (${variation.slug})` : ''} from ${ref.title}`.slice(0, 200), breakdown.summary, seg.category,
        ref.primary_world, ref.worlds, ref.industries, ref.disciplines, observedTypes, devices, referenceId, seg.id,
        breakdown.observed.responsive.changes.length > 0, observedTypes.length > 0, ref.is_sample, ref.restricted,
        JSON.stringify({ ...breakdown, variation_evidence: variation?.evidence ?? null, page_id: seg.page_id }), variation?.slug ?? null, sourceType]);
    const id = row.id as string;
    createdIds.push(id);

    // Media: a crop per viewport and one thumbnail, as WebP where the browser can encode it.
    const previews: string[] = [];
    let thumbnailKey: string | null = null;
    for (const shot of shots.get(seg.page_id) ?? []) {
      const box: Box | null = componentBox(nodes, shot.viewport);
      if (!box) continue;
      try {
        const buf = await png(shot.key);
        const img = await processImage(buf, { box, maxWidth: COMPONENT_DEFAULTS.previewMaxWidth, maxHeight: COMPONENT_DEFAULTS.previewMaxHeight }, ctx.config.capture.chromiumPath);
        if (!img) { limitations.add('Some sections lie below the cut-off of the full-page screenshot, so they have no preview.'); continue; }
        await putComponentArtifact(ctx, id, 'preview', `preview-${shot.viewport}.${ext(img.mediaType)}`, img.data, img.mediaType, shot.viewport);
        previews.push(shot.viewport);
        if (!thumbnailKey) {
          const th = await processImage(buf, { box: { ...box, h: Math.min(box.h, box.w * 0.75) }, maxWidth: COMPONENT_DEFAULTS.thumbWidth }, ctx.config.capture.chromiumPath);
          if (th) thumbnailKey = await putComponentArtifact(ctx, id, 'thumbnail', `thumbnail.${ext(th.mediaType)}`, th.data, th.mediaType, null);
        }
      } catch (e) {
        limitations.add(`Preview images could not be made: ${e instanceof Error ? e.message.slice(0, 160) : String(e)}`);
      }
    }
    const scores = componentScores(breakdown, ref.scores, previews.length);
    await ctx.db.query('UPDATE components SET thumbnail_key=$2, scores=$3, quality=$4 WHERE id=$1', [id, thumbnailKey, JSON.stringify(scores), scores.total]);
    await ctx.db.query('UPDATE segments SET component_id=$2, updated_at=now() WHERE id=$1', [seg.id, id]);

    if (tokenSet) {
      await ctx.db.query('INSERT INTO component_tokens (component_id, token_set_id) VALUES ($1,$2) ON CONFLICT DO NOTHING', [id, tokenSet.id]);
      await relate(ctx, 'component', id, 'token_set', tokenSet.id, 'uses_tokens');
    }
    await ctx.db.query(
      `INSERT INTO provenance_records (owner_type, owner_id, source_url, capture_date, import_method, original_author, licence, permission_status,
         asset_ownership, reconstruction_status, modifications, attribution, restrictions)
       VALUES ('component',$1,$2,$3,$4,$5,$6,$7,$8,'reference_only',$9,$10,$11)
       ON CONFLICT (owner_type, owner_id) DO NOTHING`,
      [id, provenance?.source_url ?? null, provenance?.capture_date ?? null, provenance?.import_method ?? null, provenance?.original_author ?? null,
        provenance?.licence ?? null, provenance?.permission_status ?? 'unknown', provenance?.asset_ownership ?? null,
        JSON.stringify([{ change: 'cropped from the reference screenshots and described; no code or text kept', at: new Date().toISOString() }]),
        provenance?.attribution ?? null, JSON.stringify(provenance?.restrictions ?? [])]);
    await relate(ctx, 'component', id, 'reference', referenceId, 'extracted_from');
    result.created.push({ id, category: seg.category, variation: variation?.slug ?? null, previews });
  }

  // Components taken from the same reference point at each other.
  for (const a of createdIds) {
    const siblings = await many(ctx.db, `SELECT id FROM components WHERE reference_id=$1 AND id <> $2`, [referenceId, a]);
    for (const b of siblings) await relate(ctx, 'component', a, 'component', b.id, 'same_source');
  }

  // Components of the same category and variation from other references are alternatives to each other.
  for (const c of result.created) {
    if (!c.variation) continue;
    const others = await many(ctx.db,
      `SELECT id FROM components WHERE category=$1 AND variation=$2 AND reference_id <> $3 AND status NOT IN ('rejected','archived')
        ORDER BY quality DESC NULLS LAST, id LIMIT 5`, [c.category, c.variation, referenceId]);
    for (const o of others) {
      await relate(ctx, 'component', c.id, 'component', o.id, 'similar', `both ${c.variation} ${c.category}`);
      await relate(ctx, 'component', o.id, 'component', c.id, 'similar', `both ${c.variation} ${c.category}`);
    }
  }

  result.limitations = [...limitations];
  await audit(ctx.db, ctx.actor, 'components.built', 'reference', referenceId, { created: createdIds, skipped: result.skipped.length, removed_stale: stale.length });
  return result;
}
