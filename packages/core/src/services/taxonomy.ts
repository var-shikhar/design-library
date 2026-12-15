import { one, many, tx } from '../db/index.ts';
import { audit, requireRole, requireLibraryCurator, visibleSql, type Ctx } from '../context.ts';
import { designWorldInput, taxonomyTermInput, TAXONOMY_KINDS } from '../domain/schemas.ts';
import { notFound, conflict, badRequest } from '../errors.ts';

export type TaxonomyKind = (typeof TAXONOMY_KINDS)[number];

/** Which columns hold each kind's slugs, so a term in use cannot be deleted silently. */
const USAGE: Partial<Record<TaxonomyKind, { table: string; column: string }[]>> = {
  industry: [{ table: '"references"', column: 'industries' }, { table: 'components', column: 'industries' }, { table: 'design_worlds', column: 'typical_industries' }],
  discipline: [{ table: '"references"', column: 'disciplines' }, { table: 'components', column: 'disciplines' }],
  page_type: [{ table: '"references"', column: 'page_types' }],
  tag: [{ table: '"references"', column: 'tags' }, { table: 'components', column: 'tags' }],
  interaction_category: [{ table: 'components', column: 'interactions' }],
};

export async function listTerms(ctx: Ctx, kind?: TaxonomyKind) {
  if (kind && !TAXONOMY_KINDS.includes(kind)) throw badRequest(`Unknown taxonomy kind ${kind}`);
  return many(ctx.db, `SELECT kind, slug, name, description, parent_slug, data, sort FROM taxonomy_terms ${kind ? 'WHERE kind = $1' : ''} ORDER BY kind, sort, name`, kind ? [kind] : []);
}

export async function upsertTerm(ctx: Ctx, input: unknown) {
  requireLibraryCurator(ctx.actor);
  const t = taxonomyTermInput.parse(input);
  return tx(ctx.db, async (c) => {
    const before = await one(c, 'SELECT * FROM taxonomy_terms WHERE kind=$1 AND slug=$2', [t.kind, t.slug]);
    const row = await one(c, `INSERT INTO taxonomy_terms (kind, slug, name, description, parent_slug, data, sort)
      VALUES ($1,$2,$3,$4,$5,$6,$7)
      ON CONFLICT (kind, slug) DO UPDATE SET name=EXCLUDED.name, description=EXCLUDED.description, parent_slug=EXCLUDED.parent_slug, data=EXCLUDED.data, sort=EXCLUDED.sort, updated_at=now()
      RETURNING kind, slug, name, description, parent_slug, data, sort`, [t.kind, t.slug, t.name, t.description, t.parent_slug ?? null, JSON.stringify(t.data), t.sort]);
    await audit(c, ctx.actor, before ? 'taxonomy.update' : 'taxonomy.create', 'taxonomy_term', `${t.kind}/${t.slug}`, { before, after: row });
    return row;
  });
}

export async function termUsage(ctx: Ctx, kind: TaxonomyKind, slug: string): Promise<number> {
  let n = 0;
  for (const u of USAGE[kind] ?? []) n += Number((await one(ctx.db, `SELECT count(*)::int AS n FROM ${u.table} WHERE $1 = ANY(${u.column})`, [slug]))!.n);
  if (kind === 'component_category') n += Number((await one(ctx.db, 'SELECT count(*)::int AS n FROM components WHERE category=$1', [slug]))!.n);
  return n;
}

export async function deleteTerm(ctx: Ctx, kind: TaxonomyKind, slug: string) {
  requireLibraryCurator(ctx.actor);
  const used = await termUsage(ctx, kind, slug);
  if (used > 0) throw conflict(`${kind} "${slug}" is used by ${used} item(s); re-tag them first`, { used });
  return tx(ctx.db, async (c) => {
    const before = await one(c, 'DELETE FROM taxonomy_terms WHERE kind=$1 AND slug=$2 RETURNING *', [kind, slug]);
    if (!before) throw notFound(kind, slug);
    await audit(c, ctx.actor, 'taxonomy.delete', 'taxonomy_term', `${kind}/${slug}`, { before });
    return { deleted: true };
  });
}

const WORLD_COLS = 'slug, name, description, characteristics, typical_industries, applications, anti_patterns, related, sort';

export async function listWorlds(ctx: Ctx) {
  // Counts cover what the caller can read: the library's approved items and their own workspace's.
  const p: unknown[] = [];
  const rv = visibleSql('r', ctx.actor, p, false);
  const cv = visibleSql('c', ctx.actor, p, false);
  return many(ctx.db, `SELECT w.slug, w.name, w.description, w.related, w.sort,
      (SELECT count(*)::int FROM "references" r WHERE (r.primary_world = w.slug OR w.slug = ANY(r.worlds)) AND ${rv}) AS reference_count,
      (SELECT count(*)::int FROM components c WHERE w.slug = ANY(c.worlds) AND ${cv}) AS component_count
    FROM design_worlds w ORDER BY w.sort, w.name`, p);
}

export async function getWorld(ctx: Ctx, slug: string) {
  const w = await one(ctx.db, `SELECT ${WORLD_COLS}, updated_at FROM design_worlds WHERE slug=$1`, [slug]);
  if (!w) throw notFound("Design world", slug);
  const knowledge = await many(ctx.db, `SELECT kind, slug, name, summary FROM knowledge_entries WHERE $1 = ANY(worlds) AND status='approved' ORDER BY kind, name`, [slug]);
  return { ...w, knowledge };
}

export async function upsertWorld(ctx: Ctx, input: unknown) {
  requireLibraryCurator(ctx.actor);
  const w = designWorldInput.parse(input);
  for (const r of w.related) if (r === w.slug) throw badRequest('A world cannot be related to itself');
  return tx(ctx.db, async (c) => {
    const before = await one(c, `SELECT ${WORLD_COLS} FROM design_worlds WHERE slug=$1`, [w.slug]);
    const row = await one(c, `INSERT INTO design_worlds (${WORLD_COLS}) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9)
      ON CONFLICT (slug) DO UPDATE SET name=EXCLUDED.name, description=EXCLUDED.description, characteristics=EXCLUDED.characteristics,
        typical_industries=EXCLUDED.typical_industries, applications=EXCLUDED.applications, anti_patterns=EXCLUDED.anti_patterns,
        related=EXCLUDED.related, sort=EXCLUDED.sort, updated_at=now()
      RETURNING ${WORLD_COLS}`, [w.slug, w.name, w.description, JSON.stringify(w.characteristics), w.typical_industries, w.applications, w.anti_patterns, w.related, w.sort]);
    await audit(c, ctx.actor, before ? 'world.update' : 'world.create', 'design_world', w.slug, { before, after: row });
    return row;
  });
}

export async function deleteWorld(ctx: Ctx, slug: string) {
  requireLibraryCurator(ctx.actor);
  requireRole(ctx.actor, 'admin');
  const used = await one(ctx.db, `SELECT (SELECT count(*) FROM "references" WHERE primary_world=$1 OR $1 = ANY(worlds)) + (SELECT count(*) FROM components WHERE $1 = ANY(worlds)) AS n`, [slug]);
  if (Number(used!.n) > 0) throw conflict(`Design world "${slug}" is used by ${used!.n} item(s)`);
  return tx(ctx.db, async (c) => {
    const before = await one(c, 'DELETE FROM design_worlds WHERE slug=$1 RETURNING *', [slug]);
    if (!before) throw notFound("Design world", slug);
    await c.query('UPDATE design_worlds SET related = array_remove(related, $1)', [slug]);
    await audit(c, ctx.actor, 'world.delete', 'design_world', slug, { before });
    return { deleted: true };
  });
}

export const worldSlugs = async (ctx: Ctx) => (await many(ctx.db, 'SELECT slug FROM design_worlds')).map((r) => r.slug as string);
