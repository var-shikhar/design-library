import { z } from 'zod';
import { one, many, tx } from '../db/index.ts';
import { audit, requireLibraryCurator, canSeeUnapproved, type Ctx } from '../context.ts';
import { notFound } from '../errors.ts';

export const KNOWLEDGE_KINDS = ['pattern', 'interaction', 'anti_pattern', 'principle'] as const;
const slugRe = /^[a-z0-9]+(-[a-z0-9]+)*$/;
export const knowledgeInput = z.object({
  kind: z.enum(KNOWLEDGE_KINDS),
  slug: z.string().regex(slugRe).max(80),
  name: z.string().min(1).max(160),
  category: z.string().min(1).max(80),
  summary: z.string().min(1).max(2000),
  // Guidance is free-form advice: each field is a sentence or a list of short points.
  guidance: z.record(z.union([z.string().max(2000), z.array(z.string().max(500)).max(20)])).default({}),
  worlds: z.array(z.string().regex(slugRe)).max(16).default([]),
  tags: z.array(z.string().max(40)).max(20).default([]),
  status: z.enum(['pending_review', 'approved', 'archived']).default('approved'),
});
export type KnowledgeInput = z.infer<typeof knowledgeInput>;

const COLS = 'id, kind, slug, name, category, summary, guidance, worlds, tags, status, updated_at';

export async function listKnowledge(ctx: Ctx, f: { kind?: string; world?: string; q?: string } = {}) {
  const where: string[] = [];
  const params: unknown[] = [];
  if (!canSeeUnapproved(ctx.actor)) where.push(`status='approved'`);
  if (f.kind) { params.push(f.kind); where.push(`kind=$${params.length}`); }
  if (f.world) { params.push(f.world); where.push(`$${params.length} = ANY(worlds)`); }
  if (f.q) { params.push(f.q); where.push(`search @@ websearch_to_tsquery('english', $${params.length})`); }
  return many(ctx.db, `SELECT ${COLS} FROM knowledge_entries ${where.length ? 'WHERE ' + where.join(' AND ') : ''} ORDER BY kind, name`, params);
}

export async function getKnowledge(ctx: Ctx, kind: string, slug: string) {
  const row = await one(ctx.db, `SELECT ${COLS} FROM knowledge_entries WHERE kind=$1 AND slug=$2`, [kind, slug]);
  if (!row || (row.status !== 'approved' && !canSeeUnapproved(ctx.actor))) throw notFound(kind, slug);
  return row;
}

export async function upsertKnowledge(ctx: Ctx, input: unknown) {
  requireLibraryCurator(ctx.actor);
  const k = knowledgeInput.parse(input);
  return tx(ctx.db, async (c) => {
    const before = await one(c, `SELECT ${COLS} FROM knowledge_entries WHERE kind=$1 AND slug=$2`, [k.kind, k.slug]);
    const row = await one(c, `INSERT INTO knowledge_entries (kind, slug, name, category, summary, guidance, worlds, tags, status)
      VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9)
      ON CONFLICT (kind, slug) DO UPDATE SET name=EXCLUDED.name, category=EXCLUDED.category, summary=EXCLUDED.summary, guidance=EXCLUDED.guidance,
        worlds=EXCLUDED.worlds, tags=EXCLUDED.tags, status=EXCLUDED.status, updated_at=now()
      RETURNING ${COLS}`, [k.kind, k.slug, k.name, k.category, k.summary, JSON.stringify(k.guidance), k.worlds, k.tags, k.status]);
    await audit(c, ctx.actor, before ? 'knowledge.update' : 'knowledge.create', 'knowledge', row.id, { before, after: row });
    return row;
  });
}
