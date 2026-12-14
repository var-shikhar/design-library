import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { tx } from './db/index.ts';
import { audit, type Ctx } from './context.ts';
import { designWorldInput, taxonomyTermInput, TAXONOMY_KINDS } from './domain/schemas.ts';
import { knowledgeInput } from './services/knowledge.ts';
import { slugify } from './util/slug.ts';

export const KNOWLEDGE_DIR = path.resolve(import.meta.dirname, '../../../knowledge/taxonomy');

export interface SeedResult { worlds: number; terms: number; knowledge: number; skipped: number; mode: 'insert-missing' | 'overwrite' }

/**
 * Loads the starter taxonomy. By default it only inserts what is missing, so a curator's
 * edits are never overwritten; pass overwrite to reset the starter rows to the files.
 */
export async function seedTaxonomy(ctx: Ctx, opts: { overwrite?: boolean; dir?: string } = {}): Promise<SeedResult> {
  const dir = opts.dir ?? KNOWLEDGE_DIR;
  const read = async (f: string) => JSON.parse(await readFile(path.join(dir, f), 'utf8'));
  const worldsRaw = await read('worlds.json');
  const worlds = (Array.isArray(worldsRaw) ? worldsRaw : worldsRaw.worlds).map((w: unknown) => designWorldInput.parse(w));
  const termsRaw = (await read('terms.json')) as Record<string, (string | [string, string])[]>;
  const terms = Object.entries(termsRaw).flatMap(([kind, list]) => {
    if (!(TAXONOMY_KINDS as readonly string[]).includes(kind)) throw new Error(`terms.json: unknown kind ${kind}`);
    return list.map((item, i) => {
      const [slug, name] = Array.isArray(item) ? item : [slugify(item), item];
      return taxonomyTermInput.parse({ kind, slug, name, sort: i });
    });
  });
  const knowledge = ((await read('knowledge.json')) as unknown[]).map((k) => knowledgeInput.parse(k));
  const res: SeedResult = { worlds: 0, terms: 0, knowledge: 0, skipped: 0, mode: opts.overwrite ? 'overwrite' : 'insert-missing' };
  const onConflict = (target: string, set: string) => (opts.overwrite ? `ON CONFLICT (${target}) DO UPDATE SET ${set}, updated_at=now()` : `ON CONFLICT (${target}) DO NOTHING`);

  await tx(ctx.db, async (c) => {
    for (const w of worlds) {
      const r = await c.query(
        `INSERT INTO design_worlds (slug, name, description, characteristics, typical_industries, applications, anti_patterns, related, sort)
         VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9) ${onConflict('slug', 'name=EXCLUDED.name, description=EXCLUDED.description, characteristics=EXCLUDED.characteristics, typical_industries=EXCLUDED.typical_industries, applications=EXCLUDED.applications, anti_patterns=EXCLUDED.anti_patterns, related=EXCLUDED.related, sort=EXCLUDED.sort')}`,
        [w.slug, w.name, w.description, JSON.stringify(w.characteristics), w.typical_industries, w.applications, w.anti_patterns, w.related, w.sort],
      );
      if (r.rowCount) res.worlds++; else res.skipped++;
    }
    for (const t of terms) {
      const r = await c.query(
        `INSERT INTO taxonomy_terms (kind, slug, name, description, sort) VALUES ($1,$2,$3,$4,$5) ${onConflict('kind, slug', 'name=EXCLUDED.name, sort=EXCLUDED.sort')}`,
        [t.kind, t.slug, t.name, t.description, t.sort],
      );
      if (r.rowCount) res.terms++; else res.skipped++;
    }
    for (const k of knowledge) {
      const r = await c.query(
        `INSERT INTO knowledge_entries (kind, slug, name, category, summary, guidance, worlds, tags, status) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9)
         ${onConflict('kind, slug', 'name=EXCLUDED.name, category=EXCLUDED.category, summary=EXCLUDED.summary, guidance=EXCLUDED.guidance, worlds=EXCLUDED.worlds, tags=EXCLUDED.tags')}`,
        [k.kind, k.slug, k.name, k.category, k.summary, JSON.stringify(k.guidance), k.worlds, k.tags, k.status],
      );
      if (r.rowCount) res.knowledge++; else res.skipped++;
    }
    await audit(c, ctx.actor, 'seed.taxonomy', null, null, { ...res });
  });
  return res;
}
