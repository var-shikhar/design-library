/**
 * The agent guide as plain Markdown (served at /agents.md), for agents that read with curl or a fetch tool and
 * cannot run the portal's JavaScript page at /agents. Short and practical: what to read first (the design skill
 * first), how to search and filter, paging, one piece by key, sample sites, the shared files, MCP and REST examples.
 * Also the short /llms.txt (llmsTxtShort), which stays under about 8 KB so no agent's fetch tool cuts it off; the
 * long index of every piece is /llms-full.txt.
 */

import { PREMIUM_DEMOS } from './premiumDemos.ts';
import { PREMIUM_MOTION_LEVELS, premiumMotionIndex } from './premiumMotion.ts';
import { PREMIUM_PATTERNS } from './premiumPatterns.ts';
import { premiumAssetsLines } from './premiumAssets.ts';
import { premiumSamples } from './premiumSamples.ts';
import { PREMIUM_TYPES } from './premiumTypes.ts';
import { premiumSectionIndex } from './premiumSections.ts';

export const MCP_TOOLS: [string, string][] = [
  ['search_premium', 'Premium pieces: design_skill true (the design method; read it first), site_checklist true (what a complete site needs; industry for one field), catalogue true, need + filters (type, section, pattern, motion, trigger, phone, limit, offset), key for one piece with its code, samples true for the sample sites (with industry: ranked by fit, closest first, with the reason), industry alone for the best sample for a business plus its pieces. Answers say total (real fits only), mark near misses weak, and give suggest when few or none fit.'],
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
    `1. The design skill: \`${o}/api/v1/premium/design-skill\` (Markdown; \`?format=skill\` gives a SKILL.md with front matter to install). The method: read the brief for its purpose, pick the motion level, build a theme, plan the page, choose few references, alter each one to the brief, critique before finishing, credit each piece in one line.`,
    `2. The catalogue: \`${o}/api/v1/premium/catalogue\` (Markdown; \`?format=json\` for JSON). Counts per type, motion level, section and pattern, every piece on one line, the sample sites, and how to choose.`,
    `3. The closest sample site: \`${o}/api/v1/premium/samples\` (\`?industry=law\`). ${samples.length ? `${samples.length} now: ${samples.map((s) => `${s.industry} (${s.motion_level})`).join(', ')}.` : 'None yet; the list is empty until samples are added.'}`,
    '4. Search for the two or three moments that deserve a piece (below), then fetch each chosen piece\'s context by key.',
    `5. Before you call a business site finished: \`${o}/api/v1/premium/site-checklist\` (\`?field=salon\` for one field, \`?format=json\`). Every page the field needs, no dead links or \`href="#"\`, every form and booking to its confirmation, privacy, terms and 404 pages, contact and hours, per-page title and meta. A few good sections are a demo, not a site.`,
    `This guide is short on purpose; \`${o}/llms.txt\` is the short map and \`${o}/llms-full.txt\` the long index of every piece, top site and pattern.`,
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
    `- \`section\`: where it goes, one of the canonical sections (${premiumSectionIndex().map((s) => `${s.id} ${s.count}`).join(', ')}); synonyms work (process -> how-it-works, timetable -> schedule, staff -> team, get in touch -> contact). List: \`${o}/api/v1/premium/sections\`.`,
    `- \`pattern\`: the design idea (${PREMIUM_PATTERNS.map((p) => p.id).join(', ')}). List: \`${o}/api/v1/premium/patterns\`.`,
    `- \`motion\`: ${PREMIUM_MOTION_LEVELS.map((m) => m.id).join(' | ')}.`,
    '- `trigger`: scroll | cursor | click | drag; `phone`: light | medium | heavy (the most phone work you accept).',
    '- `industry` (samples only): a business word, e.g. restaurant, pub, car dealer, law.',
    '',
    '## Totals and paging',
    '',
    'Every search answer says `total`, `shown`, `offset`, `next_offset` and `more` (a plain hint for the rest), plus `types_asked`, `sections_asked`, `motion_asked` and `unmatched_words`. Page with `limit` and `offset`. Every item has `motion`, `types`, `section_ids`, `guide`, `url`, `credit`, `credit_line`, `weak` and `why`.',
    '',
    '- `total` counts only pieces that really fit: strong evidence for the main words of the need (a type, a canonical section, or words in the title, keywords or section names), or the filters alone. Business words (law firm, pub, festival…) set the motion level; they never make every piece match.',
    '- `weak: true` marks a near miss, shown after the real fits only when all fits are on the first page, and not counted.',
    '- `suggest` comes when few fit: the nearest `types`, `sections` and `motion` filters and the closest `sample` site (by industry fit first, with its `reason`). Follow it rather than forcing a poor fit; a section with no piece is best built plain.',
    '',
    '## One piece by key',
    '',
    `\`GET ${o}/api/v1/premium/<key>/context\` is Markdown with the piece's own guide, motion level, patterns, what happens step by step, still frames, \`credit_line\` (one short line for the footer), looks and the page's own code. Shared text (the section guide, the shared files) is linked, not repeated.`,
    '',
    '## Sample sites',
    '',
    `\`GET ${o}/api/v1/premium/samples\` lists them (\`?industry=\` filters); \`GET ${o}/api/v1/premium/samples/<id>\` gives one with its sections (name, purpose, the piece used or null for a plain section, patterns, how it was adapted), palette, type pairing, what to avoid for that industry, and each piece's page and context URL. The site itself is at \`${o}/samples/<id>/\`.`,
    '',
    '## Using a piece as a section',
    '',
    `Each piece is a full-screen demo. Build it as one section of a normal scrolling page: its own height, its own scroll progress instead of \`DEMO.vscroll\` (which captures the wheel), pointer events on the section, the demo chrome removed. The steps: \`${o}/api/v1/premium/section-guide\`. Keep the other sections plain.`,
    '',
    '## Shared files',
    '',
    ...premiumAssetsLines(o),
    '',
    '## MCP',
    '',
    `Endpoint: \`${o}/mcp\` (Streamable HTTP, stateless, read-only). Nine tools:`,
    '',
    ...MCP_TOOLS.map(([n, u]) => `- \`${n}\`: ${u}`),
    '',
    'Examples: `search_premium {"design_skill": true}`, `search_premium {"site_checklist": true, "industry": "salon"}`, `search_premium {"catalogue": true}`, `search_premium {"samples": true, "industry": "music festival"}`, `search_premium {"need": "website for a law firm", "limit": 5}`, `search_premium {"motion": "calm", "type": "pricing"}`, `search_premium {"samples": true}`, `search_premium {"industry": "pub"}`, `search_premium {"key": "proof-wall"}`.',
    '',
    '## REST examples',
    '',
    '```bash',
    `curl "${o}/api/v1/premium/design-skill"`,
    `curl "${o}/api/v1/premium/catalogue"`,
    `curl "${o}/api/v1/premium/site-checklist?field=salon"`,
    `curl "${o}/api/v1/premium?need=website%20for%20a%20law%20firm&limit=5"`,
    `curl "${o}/api/v1/premium?motion=calm&type=pricing"`,
    `curl "${o}/api/v1/premium?type=card&limit=10&offset=10"`,
    `curl "${o}/api/v1/premium?section=team&motion=calm"`,
    `curl "${o}/api/v1/premium/sections"`,
    `curl "${o}/api/v1/premium/samples?industry=restaurant"`,
    `curl "${o}/api/v1/premium/samples/<id>"`,
    `curl "${o}/api/v1/premium/proof-wall/context"`,
    `curl "${o}/api/v1/discover?query=dark%20serif&motion=true&limit=5"`,
    '```',
    '',
    '## Rules',
    '',
    '- Keep each piece\'s `credit_line` in the page footer when you use it.',
    '- Alter each piece to the brief (subject, palette, type, timing, layout); never paste a demo\'s look as it is.',
    '- Premium pieces are our own code; Discover sites are linked only: study them, never copy their code, text, images or fonts.',
    '- Use one piece per section, and only where it helps that section (the samples use three or four); keep the other sections plain.',
    '- Deliver a complete site, not a demo: run the site checklist for the field before you finish.',
    '',
  ].join('\n');
}

/**
 * The short /llms.txt: what the library is, the order to read things, the key endpoints and MCP tools, where the
 * shared files live, and a link to the long index (/llms-full.txt). Kept under about 8 KB.
 */
export function llmsTxtShort(origin = ''): string {
  const o = origin.replace(/\/+$/, '');
  const samples = premiumSamples();
  const motion = premiumMotionIndex();
  return [
    '# Design Library (Agent Design Library)',
    '',
    `> A design-reference library for coding agents: ${PREMIUM_DEMOS.length} Premium pieces of our own code (calm, moderate and bold sections, each a self-contained page with a when-to-use guide, a motion level and a one-line credit), sample websites by industry, a design skill that teaches the method, and Discover: live sites to study by link. Read it over REST (no key needed) or MCP at ${o}/mcp.`,
    '',
    '## Start here',
    '',
    'Read in this order:',
    `1. [Design skill](${o}/api/v1/premium/design-skill): how to design with the library: purpose, motion level, theme, page plan, few references altered to the brief, a critique checklist, one-line credits. As an installable SKILL.md: ${o}/api/v1/premium/design-skill?format=skill (also ${o}/design-skill.md).`,
    `2. [Premium catalogue](${o}/api/v1/premium/catalogue): counts per type, motion level, section and pattern, and every piece on one line (?format=json for JSON).`,
    `3. [Closest sample site](${o}/api/v1/premium/samples?industry=law): a whole example site for an industry, with each section's piece or a plain section; one in full: ${o}/api/v1/premium/samples/<id>. Samples: ${samples.length ? samples.map((sm) => `${sm.industry} (${sm.motion_level})`).join(', ') : 'none yet'}.`,
    `4. Search: ${o}/api/v1/premium?need=<words>&section=<id>&motion=calm|moderate|bold (also type, pattern, trigger, phone, limit, offset). total counts only real fits; weak: true marks near misses; suggest names the nearest filters and sample when few fit.`,
    `5. One piece: ${o}/api/v1/premium/<key>/context (its guide, steps, still frames, credit_line and code). Build it as one section of a normal page: ${o}/api/v1/premium/section-guide.`,
    `6. [Site checklist](${o}/api/v1/premium/site-checklist): what a complete site needs before you finish: every page the field needs, no dead links, forms and bookings to a confirmation, legal and 404 pages (?field=salon for one field; ?format=json).`,
    '',
    `Motion follows the business: ${motion.map((m) => `${m.id} (${m.count}) for ${m.suits.slice(0, 3).join(', ')}`).join('; ')}. A website should convey what it is for.`,
    '',
    '## Key endpoints',
    `- ${o}/api/v1/premium/design-skill (Markdown; ?format=skill for SKILL.md), ${o}/api/v1/premium/site-checklist (?field=, ?format=json)`,
    `- ${o}/api/v1/premium/catalogue, ${o}/api/v1/premium/types, ${o}/api/v1/premium/sections, ${o}/api/v1/premium/patterns`,
    `- ${o}/api/v1/premium/samples (?industry=), ${o}/api/v1/premium/samples/<id>, the site itself at ${o}/samples/<id>/`,
    `- ${o}/api/v1/premium?need=… (search), ${o}/api/v1/premium/<key>/context (one piece), ${o}/api/v1/premium/section-guide`,
    `- ${o}/api/v1/discover?query=dark%20serif&motion=true (live sites, link only)`,
    '',
    '## MCP',
    `Endpoint: ${o}/mcp (Streamable HTTP, stateless, read-only). Nine tools; for design work use search_premium:`,
    '- search_premium {"design_skill": true}: the design skill. {"site_checklist": true, "industry": "<business>"}: what a complete site needs. {"catalogue": true}: the catalogue. {"samples": true, "industry": "<business>"}: samples ranked by fit, with the reason. {"industry": "<business>"}: the closest sample in full with its pieces. {"need": "…", "motion": "…", "section": "…"}: search. {"key": "<key>"}: one piece with its code.',
    `- Also: ${MCP_TOOLS.filter(([n]) => n !== 'search_premium').map(([n]) => n).join(', ')}.`,
    '',
    '## Shared files',
    ...premiumAssetsLines(o),
    '',
    '## More',
    `- [Agent guide](${o}/agents.md): searching, filters, paging, samples, MCP and curl examples.`,
    `- [Full index](${o}/llms-full.txt): every piece on its own line, the top sites from Discover and the patterns.`,
    '',
    '## Rules',
    '- Deliver a complete site, not a demo: run the site checklist for the field before you finish.',
    '- Keep each piece\'s credit_line in the page footer.',
    '- Alter a piece to the brief (subject, palette, type, timing, layout); never paste a demo\'s look as it is.',
    '- Discover sites are linked only: study them, never copy their code, text, images or fonts.',
    '',
  ].join('\n');
}
