/**
 * The agent guide as plain Markdown (served at /agents.md), for agents that read with curl or a fetch tool and
 * cannot run the portal's JavaScript page at /agents. Short and practical: what to read first, how to search and
 * filter, paging, one piece by key, sample sites, using a piece as a section, MCP and REST examples.
 */

import { PREMIUM_DEMOS } from './premiumDemos.ts';
import { PREMIUM_MOTION_LEVELS, premiumMotionIndex } from './premiumMotion.ts';
import { PREMIUM_PATTERNS } from './premiumPatterns.ts';
import { PREMIUM_AS_SECTION } from './premiumSection.ts';
import { premiumSamples } from './premiumSamples.ts';
import { PREMIUM_TYPES } from './premiumTypes.ts';

export const MCP_TOOLS: [string, string][] = [
  ['search_premium', 'Premium motion pieces: catalogue true (read first), need + filters (type, section, pattern, motion, trigger, phone, limit, offset), key for one piece with its code, samples true for the sample sites, industry for the best sample for a business plus its pieces.'],
  ['search_discover', 'Live websites to study (link only), each with a one-line style note; query, tag, motion, limit, offset.'],
  ['preview_references', 'A set of references with a light preview and their sections.'],
  ['get_sections', 'Only the sections you choose, inside a token budget.'],
  ['search_design', 'Small ranked cards of approved references, patterns and token sets.'],
  ['get_design_reference', 'One item at the depth you need (detail_level 1-3).'],
  ['get_component_reference', "One component (a workspace's own components only)."],
  ['get_design_tokens', 'Observed colours, type, spacing and more.'],
  ['get_related_references', 'Variations, alternatives and neighbours.'],
];

export function agentGuideMarkdown(origin = ''): string {
  const o = origin.replace(/\/+$/, '');
  const samples = premiumSamples();
  const motion = premiumMotionIndex();
  return [
    '# Design Library: guide for coding agents',
    '',
    `A library of ${PREMIUM_DEMOS.length} Premium motion pieces of our own code (each a self-contained page with a when-to-use guide and a credit), sample websites by industry, and Discover: live sites to study by link. Read it over REST (no key needed to read) or MCP. Take only what you need.`,
    '',
    '## Read first',
    '',
    `1. The catalogue: \`${o}/api/v1/premium/catalogue\` (Markdown; \`?format=json\` for JSON). Counts per type, motion level, section and pattern, every piece on one line, the sample sites, and how to choose.`,
    `2. The sample sites: \`${o}/api/v1/premium/samples\` (\`?industry=law\`). ${samples.length ? `${samples.length} now: ${samples.map((s) => `${s.industry} (${s.motion_level})`).join(', ')}.` : 'None yet; the list is empty until samples are added.'}`,
    `3. This guide; the long index of everything is \`${o}/llms.txt\`.`,
    '',
    '## Match the motion to the business',
    '',
    'A website should convey what it is for. Pick the motion level from the brief before picking pieces:',
    '',
    ...motion.map((m) => `- \`${m.id}\` (${m.count} pieces): ${m.what} Suits: ${m.suits.join(', ')}.`),
    '',
    'A query that names the business ranks the fitting level first: "website for a law firm" puts calm pieces first, then moderate; "pub night website" puts bold first, then moderate. Or filter with `motion=`.',
    '',
    '## Search and filters',
    '',
    `\`GET ${o}/api/v1/premium?need=<words>\` returns the best pieces for a need. Filters combine:`,
    '',
    '- `need`: plain words, e.g. "pricing for a team tool", "website for a law firm".',
    `- \`type\`: what kind of UI (${PREMIUM_TYPES.map((t) => t.id).join(', ')}). List: \`${o}/api/v1/premium/types\`.`,
    '- `section`: where it goes, e.g. hero, pricing, project list, footer.',
    `- \`pattern\`: the design idea (${PREMIUM_PATTERNS.map((p) => p.id).join(', ')}). List: \`${o}/api/v1/premium/patterns\`.`,
    `- \`motion\`: ${PREMIUM_MOTION_LEVELS.map((m) => m.id).join(' | ')}.`,
    '- `trigger`: scroll | cursor | click | drag; `phone`: light | medium | heavy (the most phone work you accept).',
    '- `industry` (samples only): a business word, e.g. restaurant, pub, car dealer, law.',
    '',
    '## Totals and paging',
    '',
    'Every search answer says `total` (how many match), `shown`, `offset`, `next_offset` and `more` (a plain hint for the rest), plus `types_asked` and `motion_asked` (what the words asked for). Page with `limit` and `offset`. Every item has `motion`, `types`, `guide` (use_for, sections, avoid_when, phone_cost, patterns), `url` and `credit`.',
    '',
    '## One piece by key',
    '',
    `\`GET ${o}/api/v1/premium/<key>/context\` is Markdown with everything needed to rebuild it: how to use it as a section, the guide, motion level, patterns, what happens step by step, still frames, credit, looks and the page's own code.`,
    '',
    '## Sample sites',
    '',
    `\`GET ${o}/api/v1/premium/samples\` lists them (\`?industry=\` filters); \`GET ${o}/api/v1/premium/samples/<id>\` gives one with its sections (name, purpose, the piece used or null for a plain section, patterns, how it was adapted), palette, type pairing, what to avoid for that industry, and each piece's page and context URL. The site itself is at \`${o}/samples/<id>/\`.`,
    '',
    '## Using a piece as a section',
    '',
    ...PREMIUM_AS_SECTION,
    '',
    '## MCP',
    '',
    `Endpoint: \`${o}/mcp\` (Streamable HTTP, stateless, read-only). Nine tools:`,
    '',
    ...MCP_TOOLS.map(([n, u]) => `- \`${n}\`: ${u}`),
    '',
    'Examples: `search_premium {"catalogue": true}`, `search_premium {"need": "website for a law firm", "limit": 5}`, `search_premium {"motion": "calm", "type": "pricing"}`, `search_premium {"samples": true}`, `search_premium {"industry": "pub"}`, `search_premium {"key": "proof-wall"}`.',
    '',
    '## REST examples',
    '',
    '```bash',
    `curl "${o}/api/v1/premium/catalogue"`,
    `curl "${o}/api/v1/premium?need=website%20for%20a%20law%20firm&limit=5"`,
    `curl "${o}/api/v1/premium?motion=calm&type=pricing"`,
    `curl "${o}/api/v1/premium?type=card&limit=10&offset=10"`,
    `curl "${o}/api/v1/premium/samples?industry=restaurant"`,
    `curl "${o}/api/v1/premium/samples/<id>"`,
    `curl "${o}/api/v1/premium/proof-wall/context"`,
    `curl "${o}/api/v1/discover?query=dark%20serif&motion=true&limit=5"`,
    '```',
    '',
    '## Rules',
    '',
    '- Keep the credit that comes with each piece (in the page footer when you use it as a section).',
    '- Premium pieces are our own code; Discover sites are linked only: study them, never copy their code, text, images or fonts.',
    '- Use one piece per section, and only where it helps that section (the samples use three or four); keep the other sections plain.',
    '',
  ].join('\n');
}
