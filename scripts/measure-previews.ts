// Measures what each preview format and each section costs an agent, on the references in the configured
// database. Text is estimated at four characters a token; a picture at about one token per 750 pixels.
//   node scripts/measure-previews.ts
import { createRuntime } from '#core/bootstrap.ts';
import { SYSTEM } from '#core/context.ts';
import { previewReferences, getSections, imageTokens, PREVIEW_FORMATS } from '#core/services/sections.ts';
import { estimateTokens } from '#core/services/retrieval.ts';

const rt = createRuntime();
const ctx = rt.ctx({ ...SYSTEM, role: 'agent', kind: 'api_key', id: 'measure' });
const ids = (await rt.db.query(`SELECT id FROM "references" WHERE status='approved' AND NOT restricted ORDER BY id`)).rows.map((r) => r.id);
if (!ids.length) { console.log('No approved references to measure.'); process.exit(0); }

console.log('Preview formats (tokens per reference, section list included):');
for (const id of ids) {
  const row: Record<string, number | string> = { id };
  for (const f of PREVIEW_FORMATS) {
    if (f === 'image') continue;
    const out = await previewReferences(ctx, { ids: [id], preview: f });
    const it = out.items[0];
    row[f] = estimateTokens(it);
    if (f === 'svg') row.svg_alone = estimateTokens(it.preview?.svg ?? '');
    if (f === 'html') row.html_alone = estimateTokens(it.preview?.html ?? '');
    if (f === 'outline') { row.look_alone = estimateTokens(it.look ?? ''); row.list_alone = estimateTokens([it.sections, it.style]); row.image_if_opened = it.image?.tokens ?? 0; }
  }
  console.log(' ', JSON.stringify(row));
}
const set = await previewReferences(ctx, { ids, preview: 'outline' });
console.log(`Set of ${ids.length} references, outline: ${estimateTokens(set)} tokens`);

console.log('Sections (brief / full tokens):');
for (const id of ids) {
  const it = (await previewReferences(ctx, { ids: [id] })).items[0];
  const all = [...it.sections.map((s: any) => s.id), ...Object.keys(it.style ?? {}).map((k) => `${id}:${k}`)];
  const sizes: string[] = [];
  for (const sid of all) {
    const b = (await getSections(ctx, { ids: [sid], max_tokens: 50_000 })).tokens;
    const f = (await getSections(ctx, { ids: [sid], detail: 'full', max_tokens: 50_000 })).tokens;
    sizes.push(`${sid} ${b}/${f}`);
  }
  console.log(`  ${id}: ${sizes.join(', ')}`);
}
console.log(`Picture at 480x300: ${imageTokens(480, 300)}; a 1440x900 screen: ${imageTokens(1440, 900)}; a 1440x3491 page: ${imageTokens(1440, 3491)}`);
await rt.close();
