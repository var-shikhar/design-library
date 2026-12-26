/**
 * The Premium catalogue: one compact page an agent reads first, so it knows what the library holds before it
 * searches. Counts per type, per section and per pattern, then every piece on one line (key, title, types,
 * sections, when to use it), then how to choose. Built from the same data as search, so it is always current.
 */

import { PREMIUM_DEMOS, PREMIUM_GUIDE, premiumDemoUrl } from './premiumDemos.ts';
import { PREMIUM_PATTERNS } from './premiumPatterns.ts';
import { PREMIUM_TYPES, premiumTypeIndex, premiumTypesOf } from './premiumTypes.ts';
import { PREMIUM_MOTION_STEP, premiumMotionIndex, premiumMotionOf } from './premiumMotion.ts';
import { PREMIUM_AS_SECTION } from './premiumSection.ts';
import { premiumSamples, sampleSummary } from './premiumSamples.ts';

/** A use_for line cut to about `max` characters at a word break, so each piece stays on one short line. */
function short(text: string, max = 120): string {
  const t = text.replace(/\s+/g, ' ').trim();
  if (t.length <= max) return t;
  const cut = t.slice(0, max);
  return `${cut.slice(0, cut.lastIndexOf(' ')).replace(/[,;:]$/, '')}…`;
}

export const PREMIUM_HOW_TO_CHOOSE = [
  'Start from the need: what the visitor should notice or do, and where on the page it goes.',
  PREMIUM_MOTION_STEP,
  'If a sample site exists for the industry, open it first (GET /api/v1/premium/samples?industry=<word>): it shows which pieces suit that kind of business and which sections stay plain.',
  'Narrow by type (what kind of UI: cards, list, menu, headline…): the counts above say how many pieces of each kind there are.',
  'Then narrow by section (where it goes) or by pattern (the design idea), and check avoid_when and phone_cost.',
  'Fetch the full context of the one or two you pick by key: the guide, what happens step by step, still frames, credit and the code.',
  'Build it as one section of a normal page (see "Using a piece as a section" below), and keep the other sections plain.',
];

export interface CatalogueOptions { origin?: string }

export function premiumCatalogueJson(opts: CatalogueOptions = {}) {
  const o = (opts.origin ?? '').replace(/\/+$/, '');
  const sections = new Map<string, number>();
  for (const d of PREMIUM_DEMOS) for (const s of PREMIUM_GUIDE[d.key]?.sections ?? []) sections.set(s, (sections.get(s) ?? 0) + 1);
  return {
    total: PREMIUM_DEMOS.length,
    by_type: premiumTypeIndex().map((t) => ({ id: t.id, name: t.name, what: t.what, count: t.count, main: t.main })),
    by_section: [...sections].map(([section, count]) => ({ section, count })).sort((a, b) => b.count - a.count || a.section.localeCompare(b.section)),
    by_motion: premiumMotionIndex().map(({ id, name, what, suits, count }) => ({ id, name, what, suits, count })),
    by_pattern: PREMIUM_PATTERNS.map((p) => ({ id: p.id, name: p.name, count: PREMIUM_DEMOS.filter((d) => PREMIUM_GUIDE[d.key]?.patterns.includes(p.id)).length })),
    pieces: PREMIUM_DEMOS.map((d) => {
      const g = PREMIUM_GUIDE[d.key];
      return { key: d.key, title: d.title, types: premiumTypesOf(d.key), motion: premiumMotionOf(d.key), sections: g?.sections ?? [], patterns: g?.patterns ?? [], trigger: g?.trigger ?? [], phone_cost: g?.phone_cost ?? null,
        when: short(g?.use_for ?? d.summary), url: `${o}${premiumDemoUrl(d.key)}`, context_url: `${o}/api/v1/premium/${d.key}/context` };
    }),
    samples: premiumSamples().map((sm) => sampleSummary(sm, o)),
    how_to_choose: PREMIUM_HOW_TO_CHOOSE,
    as_section: PREMIUM_AS_SECTION,
    endpoints: {
      search: `${o}/api/v1/premium?need=<words>&type=<id>&section=<words>&pattern=<id>&motion=calm|moderate|bold&limit=<n>&offset=<n>`,
      samples: `${o}/api/v1/premium/samples?industry=<word>`,
      agent_guide: `${o}/agents.md`,
      types: `${o}/api/v1/premium/types`,
      patterns: `${o}/api/v1/premium/patterns`,
      context: `${o}/api/v1/premium/<key>/context`,
      mcp: 'search_premium: catalogue true for this page; need, type, section, pattern, motion, limit and offset to search; key for one piece with its code; samples true for the sample sites; industry for the best sample for a business',
    },
  };
}

export function premiumCatalogueMarkdown(opts: CatalogueOptions = {}): string {
  const c = premiumCatalogueJson(opts);
  const typeName = (id: string) => PREMIUM_TYPES.find((t) => t.id === id)?.name.toLowerCase() ?? id;
  return [
    `# Premium catalogue (${c.total} pieces)`,
    '',
    'Read this first. Each piece is a self-contained motion page of our own code with a when-to-use guide and a credit to where its idea came from. Every piece moves only when the visitor scrolls, points, clicks or drags.',
    '',
    'Counts first, then every piece on one line, then how to choose (at the end).',
    '',
    `## By type (what kind of UI; ${c.by_type.length} types, a piece has 1-3, main first)`,
    '',
    ...c.by_type.map((t) => `- \`${t.id}\` ${t.name}: ${t.count} (${t.main} as main type). ${t.what}`),
    '',
    `## By section (where on the page; ${c.by_section.length} sections)`,
    '',
    c.by_section.map((s) => `${s.section} ${s.count}`).join(' · '),
    '',
    `## By motion level (how loud a piece is; match it to the business)`,
    '',
    ...c.by_motion.map((m) => `- \`${m.id}\` ${m.name}: ${m.count}. ${m.what} Suits: ${m.suits.join(', ')}.`),
    '',
    `## By pattern (the design idea; ${c.by_pattern.length} patterns)`,
    '',
    ...c.by_pattern.map((p) => `- \`${p.id}\` ${p.name}: ${p.count}`),
    '',
    '## Every piece',
    '',
    'key · title · motion · types · sections · when to use',
    '',
    ...c.pieces.map((p) => `- \`${p.key}\` · ${p.title} · ${p.motion} · ${p.types.map(typeName).join(', ') || 'no type yet'} · ${p.sections.join(', ')} · ${p.when}`),
    '',
    ...(c.samples.length ? [
      `## Sample sites by industry (${c.samples.length})`,
      '',
      'Whole example websites built from these pieces. Open the one closest to your brief first: it shows the motion level, which pieces suit that business and which sections stay plain. Details: ' + c.endpoints.samples.replace('?industry=<word>', '/<id>') + '.',
      '',
      'industry · motion · visitor goal · pieces used · page',
      '',
      ...c.samples.map((sm) => `- ${sm.industry} · ${sm.motion_level} · ${sm.visitor_goal} · ${sm.pieces_used.map((k) => `\`${k}\``).join(', ') || 'none'} · ${sm.url}`),
      '',
    ] : []),
    '## How to choose',
    '',
    ...c.how_to_choose.map((s, i) => `${i + 1}. ${s}`),
    '',
    '## Using a piece as a section',
    '',
    ...c.as_section,
    '',
    `Search: ${c.endpoints.search}. Every search answer says total (how many match), shown, offset and more (how to get the rest). One piece with its code: ${c.endpoints.context}. Over MCP: ${c.endpoints.mcp}.`,
    '',
  ].join('\n');
}
