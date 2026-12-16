import { z } from 'zod';
import type { Ctx } from '../context.ts';
import { audit, requireRole, inWorkspace, ownSql, actorWorkspace, LIBRARY } from '../context.ts';
import { one, many, tx, type Queryable } from '../db/index.ts';
import { notFound, badRequest, conflict, DilError } from '../errors.ts';
import { slug, componentPatch, segmentEdit, REVIEW_STATUSES } from '../domain/schemas.ts';
import { nodeByPath, segmentChildren, classifyBlock } from '../analysis/segment.ts';
import type { InspectedNode, PageInspection } from '../capture/types.ts';
import { processImage } from '../capture/browser.ts';
import { sniffUpload, imageSize } from '../adapters/upload.ts';
import { buildComponents, removeUnreviewed } from '../pipeline/components.ts';

/**
 * Curation: the review queue, status changes, metadata edits, section boundary fixes, manual entries
 * and relations. Every change is for curators (restricting content is for admins), writes a review
 * event or an audit row, and never lets a score approve anything.
 */

export type ItemType = 'reference' | 'component';
const TABLE: Record<ItemType, string> = { reference: '"references"', component: 'components' };

/**
 * A reference or component that the caller's workspace owns, or null. Curators work only on their own
 * workspace's items; another workspace's items read as missing, so ids cannot be probed.
 */
async function ownItem(q: Queryable, ctx: Ctx, type: ItemType | 'knowledge' | 'token_set', id: string, cols = '*', forUpdate = false) {
  if (type === 'knowledge') return one(q, `SELECT ${cols} FROM knowledge_entries WHERE id=$1`, [id]);
  const table = type === 'token_set' ? 'token_sets' : TABLE[type];
  const row = await one(q, `SELECT ${cols === '*' ? '*' : `${cols}, workspace_id`} FROM ${table} WHERE id=$1${forUpdate ? ' FOR UPDATE' : ''}`, [id]);
  return row && inWorkspace(ctx.actor, row.workspace_id) ? row : null;
}
export const REVIEW_ACTIONS = ['approve', 'reject', 'revise', 'archive', 'restore', 'reverify'] as const;
export type ReviewAction = typeof REVIEW_ACTIONS[number];

const TRANSITIONS: Record<ReviewAction, { from: string[]; to: string }> = {
  approve: { from: ['pending_review', 'needs_revision', 'reverification_required'], to: 'approved' },
  reject: { from: ['pending_review', 'needs_revision', 'reverification_required', 'approved'], to: 'rejected' },
  revise: { from: ['pending_review', 'approved', 'reverification_required'], to: 'needs_revision' },
  archive: { from: ['discovered', 'pending_review', 'needs_revision', 'approved', 'rejected', 'reverification_required'], to: 'archived' },
  restore: { from: ['archived', 'rejected'], to: 'pending_review' },
  reverify: { from: ['approved'], to: 'reverification_required' },
};

function itemType(t: string): ItemType {
  if (t !== 'reference' && t !== 'component') throw badRequest(`Unknown item type ${t}; use reference or component`);
  return t;
}

export async function reviewEvent(q: Queryable, ctx: Ctx, type: ItemType, id: string, from: string, to: string, note: string | null) {
  await q.query('INSERT INTO review_events (target_type, target_id, from_status, to_status, actor, note) VALUES ($1,$2,$3,$4,$5,$6)', [type, id, from, to, ctx.actor.id, note]);
}

// ---------------------------------------------------------------- vocabulary checks

async function checkTerms(q: Queryable, kind: string, slugs: string[] | undefined, label: string) {
  if (!slugs?.length) return;
  const known = new Set((await many(q, 'SELECT slug FROM taxonomy_terms WHERE kind=$1 AND slug = ANY($2)', [kind, slugs])).map((r) => r.slug));
  const unknown = slugs.filter((s) => !known.has(s));
  if (unknown.length) throw badRequest(`Unknown ${label}: ${unknown.join(', ')}. Add them to the taxonomy first.`, { kind, unknown });
}
async function checkWorlds(q: Queryable, slugs: (string | null | undefined)[]) {
  const list = slugs.filter((s): s is string => !!s);
  if (!list.length) return;
  const known = new Set((await many(q, 'SELECT slug FROM design_worlds WHERE slug = ANY($1)', [list])).map((r) => r.slug));
  const unknown = list.filter((s) => !known.has(s));
  if (unknown.length) throw badRequest(`Unknown design worlds: ${unknown.join(', ')}`, { unknown });
}
export async function checkVocabulary(q: Queryable, p: { category?: string; primary_world?: string | null; worlds?: string[]; industries?: string[]; disciplines?: string[]; interactions?: string[] }) {
  await checkWorlds(q, [p.primary_world, ...(p.worlds ?? [])]);
  await checkTerms(q, 'industry', p.industries, 'industries');
  await checkTerms(q, 'discipline', p.disciplines, 'disciplines');
  await checkTerms(q, 'interaction_category', p.interactions, 'interactions');
  if (p.category) await checkTerms(q, 'component_category', [p.category], 'component category');
}

// ---------------------------------------------------------------- review queue and decisions

export const queueQuery = z.object({
  type: z.enum(['reference', 'component']).optional(),
  // A query string sends one status, or several separated by commas.
  status: z.preprocess((v) => (typeof v === 'string' ? v.split(',').map((x) => x.trim()).filter(Boolean) : v),
    z.array(z.enum(REVIEW_STATUSES)).default(['pending_review', 'needs_revision', 'reverification_required'])),
  category: slug.optional(),
  limit: z.coerce.number().int().min(1).max(100).default(25),
  offset: z.coerce.number().int().min(0).default(0),
});

/**
 * What waits for a person, highest quality first. Scores only order this list; nothing here approves.
 * Each row is small (id, name, status, score, thumbnail) so the queue is cheap to page through.
 */
export async function reviewQueue(ctx: Ctx, input: unknown = {}) {
  requireRole(ctx.actor, 'curator');
  const f = queueQuery.parse(input);
  const parts: string[] = [];
  const params: unknown[] = [f.status];
  const own = ownSql('x', ctx.actor, params);
  if (f.type !== 'component') {
    parts.push(`SELECT 'reference' AS type, id, title AS name, NULL::text AS category, NULL::text AS variation, status, quality, thumbnail_key, is_sample, restricted, updated_at, id AS reference_id
      FROM "references" x WHERE status = ANY($1) AND ${own} ${f.category ? 'AND false' : ''}`);
  }
  if (f.type !== 'reference') {
    if (f.category) params.push(f.category);
    parts.push(`SELECT 'component' AS type, id, name, category, variation, status, quality, thumbnail_key, is_sample, restricted, updated_at, reference_id
      FROM components x WHERE status = ANY($1) AND ${own} ${f.category ? `AND category = $${params.length}` : ''}`);
  }
  const union = parts.join(' UNION ALL ');
  const total = (await one(ctx.db, `SELECT count(*)::int AS n FROM (${union}) q`, params))!.n;
  params.push(f.limit, f.offset);
  const items = await many(ctx.db, `SELECT * FROM (${union}) q ORDER BY quality DESC NULLS LAST, updated_at, id LIMIT $${params.length - 1} OFFSET $${params.length}`, params);
  return { items, total, limit: f.limit, offset: f.offset, note: 'Ordered by estimated quality to help prioritise review; scores never approve.' };
}

async function checkApprovable(q: Queryable, type: ItemType, row: any) {
  if (type === 'reference') {
    if (!row.title?.trim()) throw badRequest('Give the reference a title before approving it');
    return;
  }
  if (!row.name?.trim()) throw badRequest('Give the component a name before approving it');
  await checkTerms(q, 'component_category', [row.category], 'component category');
  if (row.reference_id) {
    const ref = await one(q, 'SELECT status FROM "references" WHERE id=$1', [row.reference_id]);
    if (ref && ['rejected', 'archived'].includes(ref.status)) {
      throw conflict(`Its source reference ${row.reference_id} is ${ref.status}; restore the reference first`);
    }
  }
}

/** Moves an item through the review states, with a note when it is sent back. */
export async function review(ctx: Ctx, typeIn: string, id: string, action: string, note?: string) {
  requireRole(ctx.actor, 'curator');
  const type = itemType(typeIn);
  if (!(REVIEW_ACTIONS as readonly string[]).includes(action)) throw badRequest(`Unknown review action ${action}`, { actions: REVIEW_ACTIONS });
  const t = TRANSITIONS[action as ReviewAction];
  if ((action === 'revise' || action === 'reject') && !note?.trim()) throw badRequest(`Say why in a note when you ${action === 'revise' ? 'ask for a revision' : 'reject'}`);
  return tx(ctx.db, async (c) => {
    const row = await ownItem(c, ctx, type, id, '*', true);
    if (!row) throw notFound(type === 'reference' ? 'Reference' : 'Component', id);
    if (!t.from.includes(row.status)) throw conflict(`A ${row.status} ${type} cannot be ${action}d`, { status: row.status, allowed_from: t.from });
    if (action === 'approve') await checkApprovable(c, type, row);
    await c.query(`UPDATE ${TABLE[type]} SET status=$2, updated_at=now() WHERE id=$1`, [id, t.to]);
    await reviewEvent(c, ctx, type, id, row.status, t.to, note ?? null);
    const cascaded: { id: string; to: string }[] = [];
    // When a source is rejected or archived, what was cut from it follows: unreviewed components are
    // rejected with it, approved ones are flagged for a fresh look rather than silently removed.
    if (type === 'reference' && (t.to === 'rejected' || t.to === 'archived')) {
      const comps = await many(c, `SELECT id, status FROM components WHERE reference_id=$1 AND status NOT IN ('rejected','archived') FOR UPDATE`, [id]);
      for (const comp of comps) {
        const to = comp.status === 'approved' ? 'reverification_required' : t.to;
        if (to === comp.status) continue;
        await c.query('UPDATE components SET status=$2, updated_at=now() WHERE id=$1', [comp.id, to]);
        await reviewEvent(c, ctx, 'component', comp.id, comp.status, to, `Source reference ${id} was ${t.to}`);
        cascaded.push({ id: comp.id, to });
      }
    }
    await audit(c, ctx.actor, `${type}.${action}`, type, id, { from: row.status, to: t.to, note: note ?? null, cascaded });
    return { type, id, from: row.status, status: t.to, cascaded };
  });
}

/** The review history of one item, oldest first. */
export async function reviewHistory(ctx: Ctx, typeIn: string, id: string) {
  requireRole(ctx.actor, 'curator');
  const type = itemType(typeIn);
  if (!(await ownItem(ctx.db, ctx, type, id, 'id'))) throw notFound(type === 'reference' ? 'Reference' : 'Component', id);
  return many(ctx.db, 'SELECT from_status, to_status, actor, note, created_at FROM review_events WHERE target_type=$1 AND target_id=$2 ORDER BY id', [type, id]);
}

// ---------------------------------------------------------------- metadata

export const referencePatch = z.object({
  title: z.string().min(1).max(200).optional(),
  summary: z.string().max(4000).optional(),
  primary_world: slug.nullable().optional(),
  worlds: z.array(slug).max(8).optional(),
  industries: z.array(slug).max(12).optional(),
  disciplines: z.array(slug).max(12).optional(),
  tags: z.array(slug).max(30).optional(),
  restricted: z.boolean().optional(),
}).strict();

export const curatedComponentPatch = componentPatch.extend({
  variation: slug.nullable().optional(),
  primary_world: slug.nullable().optional(),
}).strict();

function setClause(patch: Record<string, unknown>, json: Set<string>) {
  const cols = Object.keys(patch);
  return { sql: cols.map((k, i) => `${k}=$${i + 2}${json.has(k) ? '::jsonb' : ''}`).join(', '), values: cols.map((k) => (json.has(k) ? JSON.stringify(patch[k]) : patch[k])) };
}

/** Edits a reference's curated fields. Only admins may restrict or unrestrict content. */
export async function updateReference(ctx: Ctx, id: string, input: unknown) {
  requireRole(ctx.actor, 'curator');
  const patch = referencePatch.parse(input);
  if (patch.restricted !== undefined) requireRole(ctx.actor, 'admin');
  if (!Object.keys(patch).length) throw badRequest('Nothing to change');
  await checkVocabulary(ctx.db, patch);
  return tx(ctx.db, async (c) => {
    const before = await ownItem(c, ctx, 'reference', id, '*', true);
    if (!before) throw notFound('Reference', id);
    const { sql, values } = setClause(patch, new Set());
    await c.query(`UPDATE "references" SET ${sql}, updated_at=now() WHERE id=$1`, [id, ...values]);
    // Restricting a source restricts what was cut from it, so it leaves retrieval and export too.
    if (patch.restricted !== undefined) await c.query('UPDATE components SET restricted=$2, updated_at=now() WHERE reference_id=$1', [id, patch.restricted]);
    await audit(c, ctx.actor, 'reference.updated', 'reference', id, { changed: Object.keys(patch), before: Object.fromEntries(Object.keys(patch).map((k) => [k, before[k]])) });
    return one(c, 'SELECT id, title, summary, primary_world, worlds, industries, disciplines, tags, restricted, status FROM "references" WHERE id=$1', [id]);
  });
}

const EDITABLE_ANALYSIS = new Set(['summary', 'recommended', 'inferred', 'limitations', 'notes']);

/**
 * Edits a component's curated fields. Measured evidence (`analysis.observed`) cannot be overwritten:
 * a curator may correct what was inferred or recommended, and the edit is marked as theirs.
 */
export async function updateComponent(ctx: Ctx, id: string, input: unknown) {
  requireRole(ctx.actor, 'curator');
  const patch = curatedComponentPatch.parse(input);
  if (patch.restricted !== undefined) requireRole(ctx.actor, 'admin');
  if (!Object.keys(patch).length) throw badRequest('Nothing to change');
  if (patch.analysis) {
    const bad = Object.keys(patch.analysis).filter((k) => !EDITABLE_ANALYSIS.has(k));
    if (bad.length) throw badRequest(`These parts of the analysis are measured evidence or internal and cannot be edited: ${bad.join(', ')}`, { editable: [...EDITABLE_ANALYSIS] });
  }
  await checkVocabulary(ctx.db, patch);
  return tx(ctx.db, async (c) => {
    const before = await ownItem(c, ctx, 'component', id, '*', true);
    if (!before) throw notFound('Component', id);
    const { analysis, ...rest } = patch;
    const fields: Record<string, unknown> = { ...rest };
    if (analysis) {
      fields.analysis = { ...before.analysis, ...analysis, curated: { by: ctx.actor.id, at: new Date().toISOString(), fields: Object.keys(analysis) } };
    }
    if (rest.description !== undefined && !analysis?.summary) fields.analysis = { ...(fields.analysis as object ?? before.analysis), summary: rest.description };
    const { sql, values } = setClause(fields, new Set(['analysis']));
    await c.query(`UPDATE components SET ${sql}, version=version+1, updated_at=now() WHERE id=$1`, [id, ...values]);
    if (rest.variation !== undefined && rest.variation !== before.variation) {
      await c.query(`DELETE FROM relations WHERE relation='similar' AND origin='auto' AND ((from_type='component' AND from_id=$1) OR (to_type='component' AND to_id=$1))`, [id]);
    }
    await audit(c, ctx.actor, 'component.updated', 'component', id, { changed: Object.keys(patch), version: before.version + 1 });
    const after = await one(c, 'SELECT * FROM components WHERE id=$1', [id]);
    delete after.search;
    return after;
  });
}

// ---------------------------------------------------------------- section boundaries

async function loadInspection(ctx: Ctx, referenceId: string, pageId: string): Promise<PageInspection> {
  const key = `references/${referenceId}/pages/${pageId}/inspection.json`;
  if (!(await ctx.storage.exists(key))) throw conflict('This page has no inspected DOM to correct');
  return JSON.parse((await ctx.storage.get(key)).toString('utf8')) as PageInspection;
}

function bboxOf(nodes: InspectedNode[]) {
  const bs = nodes.map((n) => n.boxes?.desktop ?? (n.boxes ? Object.values(n.boxes)[0] : undefined)).filter((b): b is NonNullable<typeof b> => !!b);
  if (!bs.length) return null;
  const x = Math.min(...bs.map((b) => b.x)), y = Math.min(...bs.map((b) => b.y));
  return { x, y, w: Math.max(...bs.map((b) => b.x + b.w)) - x, h: Math.max(...bs.map((b) => b.y + b.h)) - y };
}

/** Clears the component of a section that is about to change. An approved component blocks the change. */
async function releaseComponent(ctx: Ctx, seg: any, removed: string[]) {
  if (!seg.component_id) return;
  const comp = await one(ctx.db, 'SELECT id, status FROM components WHERE id=$1', [seg.component_id]);
  if (comp && !['discovered', 'pending_review', 'needs_revision'].includes(comp.status)) {
    throw conflict(`Section ${seg.id} belongs to ${comp.status} component ${comp.id}; archive that component before changing the section`, { component_id: comp.id });
  }
  await ctx.db.query('UPDATE segments SET component_id=NULL WHERE id=$1', [seg.id]);
  if (comp) { await removeUnreviewed(ctx, comp.id); removed.push(comp.id); }
}

/**
 * Corrects detected section boundaries: rename, recategorise, split into child blocks, merge
 * neighbours, delete or restore. Unreviewed components on the changed sections are replaced by new
 * ones built from the corrected sections; approved components are never touched.
 */
export async function editSegments(ctx: Ctx, referenceId: string, input: unknown) {
  requireRole(ctx.actor, 'curator');
  const edit = segmentEdit.parse(input);
  const ref = await ownItem(ctx.db, ctx, 'reference', referenceId, 'id');
  if (!ref) throw notFound('Reference', referenceId);
  const getSeg = async (sid: string) => {
    const s = await one(ctx.db, 'SELECT * FROM segments WHERE id=$1 AND reference_id=$2', [sid, referenceId]);
    if (!s) throw notFound('Section', sid);
    return s;
  };
  const removed: string[] = [];
  const touched: string[] = [];
  let rebuild: string[] = [];

  switch (edit.op) {
    case 'rename': {
      const s = await getSeg(edit.segment_id);
      await ctx.db.query(`UPDATE segments SET label=$2, updated_at=now() WHERE id=$1`, [s.id, edit.label]);
      if (s.component_id) await ctx.db.query(`UPDATE components SET name=$2, updated_at=now() WHERE id=$1 AND status IN ('discovered','pending_review','needs_revision')`, [s.component_id, edit.label]);
      touched.push(s.id);
      break;
    }
    case 'recategorize': {
      await checkTerms(ctx.db, 'component_category', [edit.category], 'component category');
      const s = await getSeg(edit.segment_id);
      await releaseComponent(ctx, s, removed);
      await ctx.db.query(`UPDATE segments SET category=$2, confidence=1, evidence=$3, updated_at=now() WHERE id=$1`,
        [s.id, edit.category, JSON.stringify({ ...(s.evidence ?? {}), signals: [{ signal: `set by curator ${ctx.actor.id}`, weight: 1 }] })]);
      touched.push(s.id);
      if (s.status === 'active' && !s.parent_id) rebuild = [s.id];
      break;
    }
    case 'split': {
      const s = await getSeg(edit.segment_id);
      if (s.status !== 'active') throw conflict('Only an active section can be split');
      const ins = await loadInspection(ctx, referenceId, s.page_id);
      const paths = String(s.dom_path).split(',');
      const nodes = paths.map((p) => nodeByPath(ins.root, p)).filter((n): n is InspectedNode => !!n);
      // A merged section splits back into its parts; a single block splits into its child blocks.
      const parts = nodes.length > 1 ? nodes : nodes.flatMap((n) => segmentChildren(n));
      if (parts.length < 2) throw conflict('This section has fewer than two blocks inside it, so it cannot be split');
      await releaseComponent(ctx, s, removed);
      await ctx.db.query(`UPDATE segments SET status='superseded', updated_at=now() WHERE id=$1`, [s.id]);
      const total = parts.length;
      for (const [i, n] of parts.entries()) {
        const c = classifyBlock(n, { index: i, total, isFirstContent: i === 0 && s.category === 'hero' }, new Set(['header', 'footer']));
        const row = await one(ctx.db,
          `INSERT INTO segments (page_id, reference_id, parent_id, ordinal, label, category, dom_path, confidence, evidence, bbox, text_summary, origin)
           VALUES ($1,$2,NULL,$3,$4,$5,$6,$7,$8,$9,$10,'split') RETURNING id`,
          [s.page_id, referenceId, s.ordinal * 100 + i, `${s.label} part ${i + 1}`.slice(0, 120), c.category, n.path, c.confidence,
            JSON.stringify({ signals: c.evidence, split_from: s.id }), JSON.stringify(bboxOf([n])), n.text.slice(0, 500)]);
        touched.push(row.id);
        rebuild.push(row.id);
      }
      break;
    }
    case 'merge': {
      const segs = await Promise.all(edit.segment_ids.map(getSeg));
      if (new Set(segs.map((s) => s.page_id)).size > 1) throw badRequest('Only sections on the same page can be merged');
      if (segs.some((s) => s.status !== 'active')) throw conflict('Only active sections can be merged');
      const ins = await loadInspection(ctx, referenceId, segs[0].page_id);
      const ordered = [...segs].sort((a, b) => a.ordinal - b.ordinal);
      for (const s of ordered) await releaseComponent(ctx, s, removed);
      const paths = ordered.flatMap((s) => String(s.dom_path).split(','));
      const nodes = paths.map((p) => nodeByPath(ins.root, p)).filter((n): n is InspectedNode => !!n);
      const best = ordered.reduce((a, b) => (Number(b.confidence) > Number(a.confidence) ? b : a));
      await ctx.db.query(`UPDATE segments SET status='superseded', updated_at=now() WHERE id = ANY($1)`, [ordered.map((s) => s.id)]);
      const row = await one(ctx.db,
        `INSERT INTO segments (page_id, reference_id, parent_id, ordinal, label, category, dom_path, confidence, evidence, bbox, text_summary, origin)
         VALUES ($1,$2,NULL,$3,$4,$5,$6,1,$7,$8,$9,'merged') RETURNING id`,
        [ordered[0].page_id, referenceId, ordered[0].ordinal, (edit.label ?? best.label).slice(0, 120), best.category, paths.join(','),
          JSON.stringify({ signals: [{ signal: `merged by curator ${ctx.actor.id}`, weight: 1 }], merged_from: ordered.map((s) => s.id) }),
          JSON.stringify(bboxOf(nodes)), ordered.map((s) => s.text_summary).join(' ').slice(0, 500)]);
      touched.push(row.id);
      rebuild = [row.id];
      break;
    }
    case 'delete': {
      const s = await getSeg(edit.segment_id);
      await releaseComponent(ctx, s, removed);
      await ctx.db.query(`UPDATE segments SET status='deleted', updated_at=now() WHERE id=$1`, [s.id]);
      touched.push(s.id);
      break;
    }
    case 'restore': {
      const s = await getSeg(edit.segment_id);
      if (s.status === 'active') throw conflict('This section is already active');
      // Restoring a section retires everything that replaced it, through any chain of splits and merges,
      // and revives the sections it was merged with, so no part of the page is covered twice.
      // Nothing approved may depend on a section that is retired.
      const revive = new Set<string>([s.id]);
      const lineage = new Set<string>([s.id]);
      for (let grew = true; grew;) {
        grew = false;
        const next = await many(ctx.db,
          `SELECT id, evidence FROM segments WHERE reference_id=$1 AND NOT (id = ANY($2))
             AND (evidence->>'split_from' = ANY($2) OR evidence->'merged_from' ?| $2)`, [referenceId, [...lineage]]);
        for (const r of next) {
          lineage.add(r.id); grew = true;
          for (const m of (r.evidence?.merged_from ?? []) as string[]) {
            if (!lineage.has(m)) { lineage.add(m); revive.add(m); }
          }
        }
      }
      const retire = await many(ctx.db, `SELECT * FROM segments WHERE id = ANY($1) AND status='active'`, [[...lineage].filter((x) => !revive.has(x))]);
      for (const r of retire) {
        await releaseComponent(ctx, r, removed);
        await ctx.db.query(`UPDATE segments SET status='superseded', updated_at=now() WHERE id=$1`, [r.id]);
        touched.push(r.id);
      }
      const revived = await many(ctx.db, `UPDATE segments SET status='active', updated_at=now() WHERE id = ANY($1) AND status <> 'active' RETURNING id, parent_id`, [[...revive]]);
      touched.push(...revived.map((r) => r.id));
      rebuild = revived.filter((r) => !r.parent_id).map((r) => r.id);
      break;
    }
  }

  const built = rebuild.length ? await buildComponents(ctx, referenceId, { segmentIds: rebuild }) : null;
  await audit(ctx.db, ctx.actor, `segment.${edit.op}`, 'reference', referenceId, { edit, touched, removed_components: removed, built: built?.created.map((c) => c.id) ?? [] });
  const segments = await many(ctx.db, 'SELECT id, label, category, dom_path, status, origin, component_id, confidence FROM segments WHERE id = ANY($1) ORDER BY id', [touched]);
  return { op: edit.op, segments, removed_components: removed, created_components: built?.created ?? [], limitations: built?.limitations ?? [] };
}

/** The sections of a reference, page by page, for the boundary editor. */
export async function listSegments(ctx: Ctx, referenceId: string, opts: { includeInactive?: boolean } = {}) {
  requireRole(ctx.actor, 'curator');
  if (!(await ownItem(ctx.db, ctx, 'reference', referenceId, 'id'))) throw notFound('Reference', referenceId);
  return many(ctx.db,
    `SELECT s.id, s.page_id, s.parent_id, s.ordinal, s.label, s.category, s.dom_path, s.confidence, s.bbox, s.origin, s.status, s.component_id
       FROM segments s JOIN pages p ON p.id = s.page_id WHERE s.reference_id=$1 ${opts.includeInactive ? '' : `AND s.status='active'`}
      ORDER BY p.ordinal, s.ordinal, s.id`, [referenceId]);
}

// ---------------------------------------------------------------- manual entries and images

const rightsInput = z.object({
  source_url: z.string().url().max(2048).optional(),
  original_author: z.string().max(200).optional(),
  licence: z.string().max(200).optional(),
  permission_status: z.enum(['unknown', 'not_granted', 'granted', 'public_licence', 'owned', 'sample']).default('unknown'),
  asset_ownership: z.string().max(200).optional(),
  attribution: z.string().max(500).optional(),
  restrictions: z.array(z.string().max(300)).max(20).default([]),
}).default({});

export const manualReferenceInput = z.object({
  title: z.string().min(1).max(200),
  url: z.string().url().max(2048).optional(),
  summary: z.string().max(4000).default(''),
  primary_world: slug.optional(),
  worlds: z.array(slug).max(8).default([]),
  industries: z.array(slug).max(12).default([]),
  disciplines: z.array(slug).max(12).default([]),
  tags: z.array(slug).max(30).default([]),
  is_sample: z.boolean().default(false),
  rights: rightsInput,
}).strict();

export const manualComponentInput = z.object({
  name: z.string().min(1).max(200),
  category: slug,
  variation: slug.optional(),
  description: z.string().max(4000).default(''),
  reference_id: z.string().max(40).optional(),
  primary_world: slug.optional(),
  worlds: z.array(slug).max(8).default([]),
  industries: z.array(slug).max(12).default([]),
  disciplines: z.array(slug).max(12).default([]),
  interactions: z.array(slug).max(20).default([]),
  tags: z.array(slug).max(30).default([]),
  devices: z.array(z.enum(['desktop', 'tablet', 'mobile'])).min(1).default(['desktop', 'tablet', 'mobile']),
  guidance: z.object({
    structure: z.array(z.string().max(500)).max(20).default([]),
    layout_rules: z.array(z.string().max(500)).max(20).default([]),
    responsive: z.array(z.string().max(500)).max(20).default([]),
    accessibility: z.array(z.string().max(500)).max(20).default([]),
    avoid: z.array(z.string().max(500)).max(20).default([]),
  }).default({}),
  is_sample: z.boolean().default(false),
  rights: rightsInput,
}).strict();

async function writeProvenance(q: Queryable, ownerType: ItemType, id: string, r: z.infer<typeof rightsInput>, method: string, reconstruction: string) {
  await q.query(
    `INSERT INTO provenance_records (owner_type, owner_id, source_url, capture_date, import_method, original_author, licence, permission_status,
       asset_ownership, reconstruction_status, attribution, restrictions)
     VALUES ($1,$2,$3,now(),$4,$5,$6,$7,$8,$9,$10,$11)`,
    [ownerType, id, r.source_url ?? null, method, r.original_author ?? null, r.licence ?? null, r.permission_status, r.asset_ownership ?? null,
      reconstruction, r.attribution ?? null, JSON.stringify(r.restrictions)]);
}

/** A reference entered by hand, for something that cannot be imported. It starts in review. */
export async function createManualReference(ctx: Ctx, input: unknown) {
  requireRole(ctx.actor, 'curator');
  const v = manualReferenceInput.parse(input);
  await checkVocabulary(ctx.db, v);
  return tx(ctx.db, async (c) => {
    const src = await one(c, `INSERT INTO sources (kind, url, title, import_method, rights) VALUES ('agent',$1,$2,'manual',$3) RETURNING id`,
      [v.url ?? null, v.title, JSON.stringify(v.rights)]);
    const row = await one(c,
      `INSERT INTO "references" (source_id, title, url, summary, status, is_sample, primary_world, worlds, industries, disciplines, tags, capture, workspace_id)
       VALUES ($1,$2,$3,$4,'pending_review',$5,$6,$7,$8,$9,$10,$11,$12) RETURNING id`,
      [src!.id, v.title, v.url ?? null, v.summary, v.is_sample || v.rights.permission_status === 'sample', v.primary_world ?? null, v.worlds, v.industries, v.disciplines, v.tags,
        JSON.stringify({ engine: 'manual', pages: 0, limitations: ['Entered by hand: nothing was captured or measured.'] }), actorWorkspace(ctx.actor) ?? LIBRARY]);
    await writeProvenance(c, 'reference', row!.id, { ...v.rights, source_url: v.rights.source_url ?? v.url }, 'manual', 'reference_only');
    await reviewEvent(c, ctx, 'reference', row!.id, 'discovered', 'pending_review', 'created by hand');
    await audit(c, ctx.actor, 'reference.created', 'reference', row!.id, { method: 'manual' });
    return { id: row!.id as string, status: 'pending_review' };
  });
}

/** A component described by hand: written guidance, no measurements. It starts in review. */
export async function createManualComponent(ctx: Ctx, input: unknown) {
  requireRole(ctx.actor, 'curator');
  const v = manualComponentInput.parse(input);
  await checkVocabulary(ctx.db, v);
  if (v.reference_id && !(await ownItem(ctx.db, ctx, 'reference', v.reference_id, 'id'))) throw notFound('Reference', v.reference_id);
  return tx(ctx.db, async (c) => {
    const analysis = {
      version: 'breakdown/1', summary: v.description || v.name,
      observed: null, inferred: null,
      recommended: { ...v.guidance, measurements: {} },
      limitations: ['Written by a curator: nothing was measured from a capture.'],
      curated: { by: ctx.actor.id, at: new Date().toISOString(), fields: ['recommended'] },
    };
    const row = await one(c,
      `INSERT INTO components (name, description, category, variation, primary_world, worlds, industries, disciplines, interactions, tags, devices,
         reference_id, status, reconstruction_status, is_sample, analysis, source_type, workspace_id)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,'pending_review','human_authored',$13,$14,'manual',$15) RETURNING id`,
      [v.name, v.description, v.category, v.variation ?? null, v.primary_world ?? null, v.worlds, v.industries, v.disciplines, v.interactions, v.tags, v.devices,
        v.reference_id ?? null, v.is_sample || v.rights.permission_status === 'sample', JSON.stringify(analysis), actorWorkspace(ctx.actor) ?? LIBRARY]);
    const id = row!.id as string;
    await writeProvenance(c, 'component', id, v.rights, 'manual', 'human_authored');
    if (v.reference_id) await c.query(`INSERT INTO relations (from_type, from_id, to_type, to_id, relation, origin) VALUES ('component',$1,'reference',$2,'extracted_from','curator')`, [id, v.reference_id]);
    await reviewEvent(c, ctx, 'component', id, 'discovered', 'pending_review', 'created by hand');
    await audit(c, ctx.actor, 'component.created', 'component', id, { method: 'manual' });
    return { id, status: 'pending_review' };
  });
}

export const IMAGE_MAX_BYTES = 10_000_000;
const imageInput = z.object({ viewport: z.enum(['desktop', 'tablet', 'mobile', 'state', 'detail']).default('desktop'), label: slug.optional() });

/**
 * Adds a picture to a reference or component: a screenshot at a width, or a state such as hover.
 * The bytes decide the type (PNG, JPEG or WebP only); a WebP copy and a thumbnail are made where a
 * browser is available, otherwise the original is kept and the limitation is reported.
 */
export async function attachImage(ctx: Ctx, typeIn: string, id: string, file: { filename: string; body: Buffer }, input: unknown = {}) {
  requireRole(ctx.actor, 'curator');
  const type = itemType(typeIn);
  const o = imageInput.parse(input);
  const row = await ownItem(ctx.db, ctx, type, id, 'id, thumbnail_key');
  if (!row) throw notFound(type === 'reference' ? 'Reference' : 'Component', id);
  if (file.body.length > IMAGE_MAX_BYTES) throw new DilError('bad_upload', `Images may be up to ${IMAGE_MAX_BYTES / 1_000_000} MB`, 413);
  let kind: string;
  try { kind = sniffUpload(file.body, file.filename); } catch { kind = 'other'; }
  if (!['png', 'jpeg', 'webp'].includes(kind)) throw new DilError('bad_upload', 'Attach a PNG, JPEG or WebP image', 415);
  const original = { png: 'image/png', jpeg: 'image/jpeg', webp: 'image/webp' }[kind as 'png' | 'jpeg' | 'webp'];
  const name = o.viewport === 'state' || o.viewport === 'detail' ? `${o.viewport}-${o.label ?? 'image'}` : `preview-${o.viewport}`;
  const base = type === 'reference' ? `references/${id}` : `components/${id}`;
  const limitations: string[] = [];
  let data = file.body, mediaType = original, thumb: { data: Buffer; mediaType: string } | null = null;
  try {
    const img = await processImage(file.body, { maxWidth: 1600, maxHeight: 4000 }, ctx.config.capture.chromiumPath);
    if (img) { data = img.data; mediaType = img.mediaType; }
    if (!row.thumbnail_key) {
      const t = await processImage(file.body, { maxWidth: 480, maxHeight: 1200 }, ctx.config.capture.chromiumPath);
      if (t) thumb = { data: t.data, mediaType: t.mediaType };
    }
  } catch (e) {
    limitations.push(`Kept the original image; no browser was available to convert it (${e instanceof Error ? e.message.slice(0, 120) : String(e)}).`);
  }
  const ext = (m: string) => (m === 'image/webp' ? 'webp' : m === 'image/png' ? 'png' : 'jpg');
  const put = async (artifactKind: string, path: string, body: Buffer, mt: string, variant: string | null) => {
    const key = `${base}/${path}`;
    const r = await ctx.storage.put(key, body, mt);
    await ctx.db.query(
      `INSERT INTO artifacts (owner_type, owner_id, kind, path, media_type, storage_key, size, sha256, variant) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9)
       ON CONFLICT (owner_type, owner_id, path) DO UPDATE SET kind=EXCLUDED.kind, media_type=EXCLUDED.media_type, storage_key=EXCLUDED.storage_key,
         size=EXCLUDED.size, sha256=EXCLUDED.sha256, variant=EXCLUDED.variant, created_at=now()`,
      [type, id, artifactKind, path, mt, key, r.size, r.sha256, variant]);
    return key;
  };
  const key = await put(o.viewport === 'state' ? 'state' : 'preview', `${name}.${ext(mediaType)}`, data, mediaType, o.viewport);
  let thumbnailKey = row.thumbnail_key as string | null;
  if (thumb) {
    thumbnailKey = await put('thumbnail', `thumbnail.${ext(thumb.mediaType)}`, thumb.data, thumb.mediaType, null);
    await ctx.db.query(`UPDATE ${TABLE[type]} SET thumbnail_key=$2, updated_at=now() WHERE id=$1`, [id, thumbnailKey]);
  }
  const size = imageSize(file.body);
  await audit(ctx.db, ctx.actor, `${type}.image_attached`, type, id, { key, viewport: o.viewport, width: size?.width ?? null, height: size?.height ?? null });
  return { key, media_type: mediaType, thumbnail_key: thumbnailKey, limitations };
}

// ---------------------------------------------------------------- relations

const RELATION_TYPES = ['reference', 'component', 'knowledge', 'token_set'] as const;
const CURATED_RELATIONS = ['variation_of', 'alternative', 'similar', 'same_world', 'uses_pattern', 'uses_interaction', 'uses_tokens', 'related'] as const;
export const relationInput = z.object({
  from_type: z.enum(RELATION_TYPES), from_id: z.string().min(1).max(40),
  to_type: z.enum(RELATION_TYPES), to_id: z.string().min(1).max(40),
  relation: z.enum(CURATED_RELATIONS),
  note: z.string().max(500).default(''),
}).strict();

const OWNER_TABLE: Record<string, string> = { reference: '"references"', component: 'components', knowledge: 'knowledge_entries', token_set: 'token_sets' };

/** Links two library items. A curator's link is kept apart from the importer's automatic ones. */
export async function addRelation(ctx: Ctx, input: unknown) {
  requireRole(ctx.actor, 'curator');
  const r = relationInput.parse(input);
  if (r.from_type === r.to_type && r.from_id === r.to_id) throw badRequest('An item cannot be related to itself');
  for (const [t, i] of [[r.from_type, r.from_id], [r.to_type, r.to_id]] as const) {
    if (!(await ownItem(ctx.db, ctx, t as any, i, 'id'))) throw notFound(t.replace('_', ' '), i);
  }
  if (r.relation === 'variation_of' && (r.from_type !== 'component' || r.to_type !== 'component')) throw badRequest('variation_of links two components');
  const row = await one(ctx.db,
    `INSERT INTO relations (from_type, from_id, to_type, to_id, relation, origin, note) VALUES ($1,$2,$3,$4,$5,'curator',$6)
     ON CONFLICT (from_type, from_id, to_type, to_id, relation) DO UPDATE SET origin='curator', note=EXCLUDED.note RETURNING id`,
    [r.from_type, r.from_id, r.to_type, r.to_id, r.relation, r.note]);
  await audit(ctx.db, ctx.actor, 'relation.added', r.from_type, r.from_id, { ...r, relation_id: row!.id });
  return { id: Number(row!.id), ...r, origin: 'curator' };
}

export async function removeRelation(ctx: Ctx, relationId: number) {
  requireRole(ctx.actor, 'curator');
  const found = await one(ctx.db, 'SELECT * FROM relations WHERE id=$1', [relationId]);
  if (!found || !(await ownItem(ctx.db, ctx, found.from_type, found.from_id, 'id'))) throw notFound('Relation', String(relationId));
  const row = await one(ctx.db, 'DELETE FROM relations WHERE id=$1 RETURNING *', [relationId]);
  if (!row) throw notFound('Relation', String(relationId));
  await audit(ctx.db, ctx.actor, 'relation.removed', row.from_type, row.from_id, { relation: row.relation, to_type: row.to_type, to_id: row.to_id, origin: row.origin });
  return { removed: relationId };
}

/** Every link touching an item, with the other side's type and id. */
export async function listRelations(ctx: Ctx, type: string, id: string) {
  requireRole(ctx.actor, 'curator');
  if (['reference', 'component', 'token_set'].includes(type) && !(await ownItem(ctx.db, ctx, type as any, id, 'id'))) throw notFound(type.replace('_', ' '), id);
  return many(ctx.db,
    `SELECT id, relation, origin, note,
            CASE WHEN from_type=$1 AND from_id=$2 THEN 'out' ELSE 'in' END AS direction,
            CASE WHEN from_type=$1 AND from_id=$2 THEN to_type ELSE from_type END AS other_type,
            CASE WHEN from_type=$1 AND from_id=$2 THEN to_id ELSE from_id END AS other_id
       FROM relations WHERE (from_type=$1 AND from_id=$2) OR (to_type=$1 AND to_id=$2) ORDER BY relation, id`, [type, id]);
}
