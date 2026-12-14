import type { Ctx } from '../context.ts';
import { audit } from '../context.ts';
import { one, many } from '../db/index.ts';
import { DilError } from '../errors.ts';
import type { PageInspection, InspectedNode } from '../capture/types.ts';
import { pageFactsFrom, siteFacts, type PageFacts, type SiteFacts } from '../analysis/facts.ts';
import { classify, type Classification, type WorldSignals } from '../analysis/classify.ts';
import { scoreReference, type QualityScores, type Weights } from '../analysis/score.ts';
import { heuristicReview } from '../analysis/review.ts';
import { nodeByPath, type DetectedSegment } from '../analysis/segment.ts';
import { createProvider, runReview, type AiProvider, type ReviewBrief, type ReviewOutcome } from '../ai/index.ts';

/**
 * Analysis of a captured reference, in two steps that the import runs as separate stages.
 *
 * 1. `analyseReference` is deterministic: it segments every page, extracts design tokens, separates
 *    observed from inferred interactions, suggests a classification and computes quality scores.
 * 2. `reviewReference` writes the design review: from rules by default, or from the configured language
 *    model, whose answer is validated and kept to the library's vocabulary.
 *
 * Everything written here is a suggestion stored in `references.analysis`. The curated fields
 * (worlds, industries, disciplines, tags) and the review status are never changed: scores do not approve.
 */

export const ANALYSIS_VERSION = 'analysis/1';
export const ANALYSIS_JOB = 'analysis.run';

export interface Prepared {
  referenceId: string;
  title: string;
  url: string | null;
  pageTypes: string[];
  pages: PageFacts[];
  facts: SiteFacts;
  classification: Classification;
  scores: QualityScores;
  allowed: { worlds: string[]; industries: string[]; disciplines: string[] };
}

async function loadInspection(ctx: Ctx, referenceId: string, pageId: string): Promise<PageInspection | null> {
  const key = `references/${referenceId}/pages/${pageId}/inspection.json`;
  if (!(await ctx.storage.exists(key))) return null;
  return JSON.parse((await ctx.storage.get(key)).toString('utf8')) as PageInspection;
}

async function vocabulary(ctx: Ctx) {
  const worlds = await many(ctx.db, 'SELECT slug, characteristics FROM design_worlds ORDER BY sort, slug');
  const terms = await many(ctx.db, `SELECT kind, slug FROM taxonomy_terms WHERE kind IN ('industry','discipline') ORDER BY sort, slug`);
  return {
    worldSignals: worlds.map((w: any) => ({ slug: w.slug, signals: w.characteristics?.signals ?? {} })) as WorldSignals[],
    allowed: {
      worlds: worlds.map((w: any) => w.slug as string),
      industries: terms.filter((t: any) => t.kind === 'industry').map((t: any) => t.slug as string),
      disciplines: terms.filter((t: any) => t.kind === 'discipline').map((t: any) => t.slug as string),
    },
  };
}

async function weightsFor(ctx: Ctx, artifactType: string): Promise<Partial<Weights> | undefined> {
  const row = await one(ctx.db, `SELECT value FROM settings WHERE key='scoring.weights'`);
  return row?.value?.[artifactType] ?? undefined;
}

/** Loads the captured pages and computes facts, classification and scores, without writing anything. */
export async function prepare(ctx: Ctx, referenceId: string): Promise<Prepared | null> {
  const ref = await one(ctx.db, 'SELECT id, title, url, page_types FROM "references" WHERE id=$1', [referenceId]);
  if (!ref) throw new DilError('not_found', `Reference ${referenceId} was not found`, 404);
  const rows = await many(ctx.db, 'SELECT id, url, inspection FROM pages WHERE reference_id=$1 ORDER BY ordinal', [referenceId]);
  const pages: PageFacts[] = [];
  for (const r of rows) {
    if (r.inspection?.screenshot_only || r.inspection?.document_only) continue;
    const ins = await loadInspection(ctx, referenceId, r.id);
    if (!ins) continue;
    pages.push(pageFactsFrom(r.id, r.url, r.inspection?.page_type ?? null, ins));
  }
  if (!pages.length) return null;
  const facts = siteFacts(pages);
  const vocab = await vocabulary(ctx);
  const classification = classify(facts, { worlds: vocab.worldSignals, disciplines: vocab.allowed.disciplines, pageTypes: pages.map((p) => p.pageType) });
  const scores = scoreReference(facts, classification, { artifactType: 'reference', weights: await weightsFor(ctx, 'reference') });
  return { referenceId, title: ref.title, url: ref.url, pageTypes: ref.page_types ?? [], pages, facts, classification, scores, allowed: vocab.allowed };
}

function bboxOf(root: InspectedNode, path: string) {
  const node = nodeByPath(root, path.split(',')[0]);
  const boxes = node?.boxes;
  if (!boxes) return null;
  return boxes.desktop ?? Object.values(boxes)[0] ?? null;
}

/**
 * Replaces the detected segments of each page. A page where a curator has already corrected segments,
 * or where a segment became a component, keeps what it has: their work is never overwritten.
 */
async function writeSegments(ctx: Ctx, p: Prepared) {
  let written = 0;
  const keptPages: string[] = [];
  for (const page of p.pages) {
    const touched = await one(ctx.db,
      `SELECT count(*)::int AS n FROM segments WHERE page_id=$1 AND (origin <> 'detected' OR component_id IS NOT NULL OR status <> 'active')`, [page.pageId]);
    if (touched.n > 0) { keptPages.push(page.pageId); continue; }
    await ctx.db.query(`DELETE FROM segments WHERE page_id=$1 AND origin='detected' AND component_id IS NULL`, [page.pageId]);
    let ordinal = 0;
    const insert = async (seg: DetectedSegment, parentId: string | null) => {
      const row = await one(ctx.db,
        `INSERT INTO segments (page_id, reference_id, parent_id, ordinal, label, category, dom_path, confidence, evidence, bbox, text_summary, origin)
         VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,'detected') RETURNING id`,
        [page.pageId, p.referenceId, parentId, ordinal++, seg.label.slice(0, 120), seg.category, seg.path, Math.round(seg.confidence * 1000) / 1000,
          JSON.stringify({ signals: seg.evidence, interactions: seg.interactions.map((i) => ({ type: i.type, level: i.level, method: i.method })) }),
          JSON.stringify(bboxOf(page.inspection.root, seg.path)), seg.text.slice(0, 500)]);
      written++;
      for (const c of seg.children) await insert(c, row.id);
    };
    for (const seg of page.segments) await insert(seg, null);
  }
  return { written, keptPages };
}

async function writeTokens(ctx: Ctx, p: Prepared) {
  const ref = await one(ctx.db, 'SELECT is_sample FROM "references" WHERE id=$1', [p.referenceId]);
  const existing = await one(ctx.db, `SELECT id FROM token_sets WHERE owner_type='reference' AND owner_id=$1 AND observed ORDER BY created_at LIMIT 1`, [p.referenceId]);
  if (existing) {
    await ctx.db.query('UPDATE token_sets SET tokens=$2, name=$3, is_sample=$4, updated_at=now() WHERE id=$1',
      [existing.id, JSON.stringify(p.facts.tokens), `${p.title} (observed)`, ref?.is_sample ?? false]);
    return existing.id as string;
  }
  const row = await one(ctx.db, `INSERT INTO token_sets (name, owner_type, owner_id, tokens, observed, is_sample) VALUES ($1,'reference',$2,$3,true,$4) RETURNING id`,
    [`${p.title} (observed)`, p.referenceId, JSON.stringify(p.facts.tokens), ref?.is_sample ?? false]);
  return row.id as string;
}

function tokenSummary(f: SiteFacts) {
  const t = f.tokens;
  return {
    colours: t.colour.slice(0, 12).map((c) => ({ value: c.value, role: c.role ?? null, count: c.count ?? null })),
    families: t.typography.families.map((x) => ({ name: x.name, role: x.role ?? null })),
    type_scale_px: t.typography.scale.map((s) => s.px).filter((x) => x != null),
    weights: t.typography.weights,
    spacing_px: t.spacing.map((s) => s.px).filter((x) => x != null).slice(0, 16),
    radii: t.radii.map((r) => r.value),
    shadows: t.shadows.length,
    containers: t.containers,
    breakpoints: t.breakpoints.map((b) => b.px ?? b.query),
  };
}

const brief = (i: { type: string; target: string; level: string; method: string; detail?: unknown }) =>
  ({ type: i.type, target: String(i.target).slice(0, 120), level: i.level, method: i.method });

/** What the deterministic step stores. Observed measurements and inferred suggestions stay apart. */
function analysisJson(p: Prepared, tokenSetId: string, seg: { written: number; keptPages: string[] }) {
  const f = p.facts;
  return {
    version: ANALYSIS_VERSION,
    analysed_at: new Date().toISOString(),
    token_set_id: tokenSetId,
    observed: {
      pages: f.pages,
      engine: f.engine,
      tokens: tokenSummary(f),
      signals: f.signals,
      segments: { count: f.segmentCount, written: seg.written, low_confidence: f.lowConfidenceSegments, categories: f.categories, kept_curated_pages: seg.keptPages },
      interactions: {
        observed: f.interactions.observed.map(brief),
        supplied: f.interactions.supplied.map(brief),
      },
      responsive: f.responsive,
      accessibility: p.classification.accessibility,
      content: { words: f.wordCount, headings: f.headings.slice(0, 30), images: f.images, forms: f.forms, links: f.links, buttons: f.buttons, nav: f.navPresent },
      fonts: f.fonts,
      limitations: f.limitations,
    },
    inferred: {
      note: 'Suggestions from rules over the observed facts. A curator decides what is kept.',
      interactions: f.interactions.inferred.map(brief),
      classification: { ...p.classification, accessibility: undefined },
      anti_patterns: p.scores.anti_patterns,
    },
  };
}

/** Step 1: segments, tokens, classification and scores. Returns null when no page has a DOM to analyse. */
export async function analyseReference(ctx: Ctx, referenceId: string): Promise<{ prepared: Prepared | null; detail: Record<string, unknown> }> {
  const p = await prepare(ctx, referenceId);
  if (!p) {
    const analysis = { version: ANALYSIS_VERSION, analysed_at: new Date().toISOString(), observed: null, note: 'No page with a DOM was captured, so there was nothing to measure. Screenshots and PDFs are kept for a curator to review.' };
    await ctx.db.query('UPDATE "references" SET analysis=$2, updated_at=now() WHERE id=$1', [referenceId, JSON.stringify(analysis)]);
    return { prepared: null, detail: { skipped: true, reason: 'no_dom' } };
  }
  const seg = await writeSegments(ctx, p);
  const tokenSetId = await writeTokens(ctx, p);
  const old = await one(ctx.db, 'SELECT analysis FROM "references" WHERE id=$1', [referenceId]);
  const analysis = { ...analysisJson(p, tokenSetId, seg), ...(old?.analysis?.ai ? { ai: old.analysis.ai, review: old.analysis.review, recommended: old.analysis.recommended, summary: old.analysis.summary } : {}) };
  await ctx.db.query('UPDATE "references" SET analysis=$2, scores=$3, quality=$4, updated_at=now() WHERE id=$1',
    [referenceId, JSON.stringify(analysis), JSON.stringify(p.scores), p.scores.total]);
  await audit(ctx.db, ctx.actor, 'reference.analysed', 'reference', referenceId, { segments: seg.written, quality: p.scores.total });
  return {
    prepared: p,
    detail: {
      pages: p.pages.length, segments: seg.written, kept_curated_pages: seg.keptPages.length, token_set_id: tokenSetId, quality: p.scores.total,
      worlds: p.classification.worlds.map((w) => w.slug), interactions_observed: p.facts.interactions.observed.length, interactions_inferred: p.facts.interactions.inferred.length,
    },
  };
}

const MAX_IMAGE_BYTES = 3_500_000; // keeps base64 under the 5 MB most providers accept

async function screenshotsFor(ctx: Ctx, p: Prepared, max: number) {
  const out: ReviewBrief['images'] = [];
  const notes: string[] = [];
  if (max <= 0) return { images: out, notes };
  const page = p.pages[0];
  const shots = await many(ctx.db, `SELECT viewport, screenshot_key FROM captures WHERE page_id=$1 AND screenshot_key IS NOT NULL ORDER BY CASE viewport WHEN 'desktop' THEN 0 WHEN 'mobile' THEN 1 ELSE 2 END`, [page.pageId]);
  for (const s of shots) {
    if (out.length >= max) break;
    const buf = await ctx.storage.get(s.screenshot_key);
    if (buf.length > MAX_IMAGE_BYTES) { notes.push(`The ${s.viewport} screenshot was too large to send (${Math.round(buf.length / 1e6)} MB).`); continue; }
    out.push({ media_type: 'image/png', data: buf.toString('base64'), label: `${s.viewport} screenshot of ${page.url ?? 'the first page'}` });
  }
  return { images: out, notes };
}

export function buildBrief(p: Prepared, images: ReviewBrief['images']): ReviewBrief {
  const f = p.facts;
  return {
    reference: { id: p.referenceId, title: p.title, url: p.url, page_types: p.pageTypes },
    observed: {
      pages: f.pages, engine: f.engine, tokens: tokenSummary(f), signals: f.signals,
      segments: { count: f.segmentCount, categories: f.categories }, repeated_groups: f.repeatedGroups.slice(0, 10),
      interactions_observed: f.interactions.observed.slice(0, 30).map(brief), interactions_supplied: f.interactions.supplied.slice(0, 30).map(brief),
      responsive: f.responsive, accessibility: p.classification.accessibility.checks, fonts: f.fonts, headings: f.headings.slice(0, 20),
      content: { words: f.wordCount, images: f.images, forms: f.forms, buttons: f.buttons, nav: f.navPresent }, limitations: f.limitations,
    },
    heuristics: {
      worlds: p.classification.worlds, industries: p.classification.industries, disciplines: p.classification.disciplines,
      inferred_interactions: f.interactions.inferred.slice(0, 20).map(brief),
      scores: Object.fromEntries(Object.entries(p.scores.criteria).map(([k, v]) => [k, v.score])), total: p.scores.total, anti_patterns: p.scores.anti_patterns,
    },
    page_text: f.text.slice(0, 7000),
    allowed: p.allowed,
    images,
  };
}

/** Step 2: the design review. Never throws for a provider problem; the rule-based review is kept instead. */
export async function reviewReference(ctx: Ctx, referenceId: string, prepared?: Prepared | null, provider: AiProvider | null = createProvider(ctx.config.ai)): Promise<{ outcome: ReviewOutcome | null; detail: Record<string, unknown> }> {
  const p = prepared === undefined ? await prepare(ctx, referenceId) : prepared;
  if (!p) return { outcome: null, detail: { skipped: true, reason: 'no_dom' } };
  const draft = heuristicReview(p.facts, p.classification, p.scores, p.title);
  const shots = provider?.capabilities.vision ? await screenshotsFor(ctx, p, ctx.config.ai.maxImages) : { images: [], notes: [] };
  const outcome = await runReview(ctx, buildBrief(p, shots.images), draft, provider);
  outcome.notes.push(...shots.notes);
  const r = outcome.review;
  const row = await one(ctx.db, 'SELECT analysis, summary FROM "references" WHERE id=$1', [referenceId]);
  const analysis = row?.analysis ?? {};
  const ai = { provider: outcome.provider, model: outcome.model, cached: outcome.cached, input_hash: outcome.input_hash, fallback: outcome.fallback,
    notes: outcome.notes, error: outcome.error ?? null, usage: outcome.usage ?? null, images_sent: shots.images.length, reviewed_at: new Date().toISOString() };
  const next = {
    ...analysis,
    summary: r.summary,
    review: { source: outcome.fallback || outcome.provider === 'heuristic' ? 'rules' : 'model', ...r },
    recommended: { improvements: r.improvements, do_not_copy: r.do_not_copy, suitable_uses: r.suitable_uses, unsuitable_uses: r.unsuitable_uses },
    ai,
  };
  // The summary column is a curated field: only fill it while it is empty or still holds the last automatic summary.
  const keepSummary = row?.summary && row.summary !== analysis.summary;
  await ctx.db.query(`UPDATE "references" SET analysis=$2, summary=CASE WHEN $3 THEN summary ELSE $4 END, updated_at=now() WHERE id=$1`,
    [referenceId, JSON.stringify(next), !!keepSummary, r.summary]);
  await audit(ctx.db, ctx.actor, 'reference.reviewed_by_ai', 'reference', referenceId, { provider: outcome.provider, model: outcome.model, cached: outcome.cached, fallback: outcome.fallback });
  return { outcome, detail: { provider: outcome.provider, model: outcome.model, cached: outcome.cached, fallback: outcome.fallback, error: outcome.error ?? null, notes: outcome.notes } };
}

/** The standalone re-analysis job, run by the worker. */
export async function runAnalysisJob(ctx: Ctx, referenceId: string, opts: { review?: boolean } = {}) {
  const a = await analyseReference(ctx, referenceId);
  const r = opts.review === false ? null : await reviewReference(ctx, referenceId, a.prepared);
  return { analyse: a.detail, review: r?.detail ?? { skipped: true } };
}
