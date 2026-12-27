import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { z } from 'zod';
import type { Ctx } from '#core/context.ts';
import { DilError, notFound } from '#core/errors.ts';
import * as retrieval from '#core/services/retrieval.ts';
import * as sections from '#core/services/sections.ts';
import { listDiscover } from '#core/services/discover.ts';
import { premiumCredit, premiumCreditLine, searchPremium } from '#core/recreate/premiumDemos.ts';
import { premiumDesignSkillMarkdown } from '#core/recreate/premiumDesignSkill.ts';
import { siteChecklistMarkdown } from '#core/recreate/premiumSiteChecklist.ts';
import { PREMIUM_PATTERNS } from '#core/recreate/premiumPatterns.ts';
import { PREMIUM_STEPS, premiumFrames } from '#core/recreate/premiumSteps.ts';
import { premiumContext } from '#core/recreate/premiumContext.ts';
import { premiumCatalogueMarkdown } from '#core/recreate/premiumCatalogue.ts';
import { PREMIUM_TYPES } from '#core/recreate/premiumTypes.ts';
import { premiumSectionIndex } from '#core/recreate/premiumSections.ts';
import { PREMIUM_MOTION_LEVELS } from '#core/recreate/premiumMotion.ts';
import { findPremiumSamples, premiumSamples, rankPremiumSamples, sampleDetail, sampleSummary } from '#core/recreate/premiumSamples.ts';

/**
 * The read-only MCP tools. Each one wraps the same retrieval service as the REST API, so an
 * agent sees exactly what a REST caller with the same key sees: approved, unrestricted items only,
 * pictures as links, never bytes. Answers are compact JSON to keep the agent's context small.
 */

export const SERVER_INSTRUCTIONS = `Agent Design Library: curated, human-reviewed design references for building interfaces.
Take only the parts you need. preview_references gives a set of references, each with a one-line look, a picture link and a list of its sections with their sizes in tokens.
Then get_sections returns only the sections you choose (a hero, a form, the colours, the type), inside a token budget.
search_design finds single items as small cards; get_design_reference opens one (detail_level 2: visuals and summary; 3: everything)
and get_component_reference opens a component you will build (code_format react returns it as a React component). get_design_tokens returns observed colours, type, spacing and more; get_related_references finds variations and alternatives.
Every picture is a URL, never inline data. Observed facts, inferences and recommendations are kept apart; treat recommendations as advice, not measurements.
search_discover lists Discover: other people's live websites we link to but may not copy. Each card has a one-line style note (kind of site, theme, type, motion, mood) so you can pick one without opening it; motion true keeps only sites with real movement. For premium pieces of our own (calm, moderate and bold sections), use search_premium. Read the design skill first: search_premium design_skill true gives the method to follow (read the brief for its purpose, pick the motion level, build a theme, plan the page, choose few references, alter each to the brief instead of copying it, critique before finishing, credit each piece in one line). Before you call a business site finished, search_premium site_checklist true (with industry for one field) gives what a complete site needs: every page the field needs, no dead links, forms and bookings that reach a confirmation, legal and 404 pages. Then search_premium catalogue true: one page that counts the pieces per type (cards, lists, menus, headlines…), per section and per pattern, and lists every piece on one line. Then describe the need ("scroll effect for a project list") and get pieces with a when-to-use guide (trigger, use_for, sections, avoid_when, phone_cost), what happens step by step, still frames and a page link; add type to keep one kind of UI. Every search answer says total (only pieces that really fit; near misses come after them marked weak and are not counted), shown and more; page with offset. When few or none fit, suggest names the nearest type, section and motion filters and the closest sample site: follow it rather than forcing a poor fit. section takes canonical ids (team, how-it-works, schedule, contact…) or synonyms. Then call search_premium with key to get that one piece's full context with its code, ready to rebuild. Match the motion level to the business: calm for law, finance, health, public services and B2B; moderate for restaurants, shops and studios; bold for nightlife, music, festivals and games (motion filters; a need naming the business ranks the fitting level first). search_premium with samples true lists whole sample sites by industry (add industry to rank them by fit, closest first, with the reason); with industry alone ("pub", "law firm") it returns the closest sample with its sections and pieces. Each piece is a full-screen demo: build it as one section of a normal page, as the catalogue and the context bundle explain.
Only approved items are returned. Reference material is for inspiration and measurement; do not copy protected assets, code or fonts.`;

const READ_ONLY = { readOnlyHint: true, destructiveHint: false, idempotentHint: true, openWorldHint: false } as const;
const VIEWPORT = z.enum(['desktop', 'tablet', 'mobile']);

export const toolShapes = {
  search_design: {
    query: z.string().max(500).optional().describe('What you are looking for, in plain words, e.g. "editorial hero for an architecture studio"'),
    reference_type: z.enum([...retrieval.REFERENCE_TYPES, 'any']).optional().describe('Limit to one kind of item; default any'),
    category: z.string().max(60).optional().describe('Component category slug, e.g. hero, navigation, pricing, forms'),
    design_world: z.string().max(60).optional().describe('Design world slug, e.g. editorial, swiss-international, minimalist'),
    industry: z.string().max(60).optional().describe('Industry slug, e.g. healthcare, architecture-interior'),
    tags: z.array(z.string().max(60)).max(10).optional().describe('Tag slugs that must all match'),
    limit: z.number().int().min(1).max(50).optional().describe('How many results; default 10'),
    compact: z.boolean().optional().describe('Default true: smallest cards. False adds the reason each result matched'),
  },
  get_design_reference: {
    reference_id: z.string().min(1).max(60).describe('An id from search_design: REF-…, CMP-…, KNW-…, TOK-… or a design world slug'),
    detail_level: z.number().int().min(1).max(3).optional().describe('1 card, 2 visuals and summary (default), 3 measurements, constraints, states, accessibility and guidance'),
  },
  get_component_reference: {
    component_id: z.string().min(1).max(40).describe('A component id, CMP-…'),
    viewport: VIEWPORT.optional().describe('Only this width'),
    include_behaviour: z.boolean().optional().describe('Default true: interactions and responsive changes'),
    include_guidance: z.boolean().optional().describe('Default true: recommendations and limitations'),
    include_code: z.boolean().optional().describe('Default true: the code, when the component has code that may be reused'),
    code_format: z.enum(retrieval.CODE_FORMATS).optional().describe('html (default), react (a ready React component instead of the HTML) or both'),
    detail_level: z.number().int().min(2).max(3).optional().describe('2 pictures and summary, 3 (default) adds measurements, guidance and code'),
  },
  get_design_tokens: {
    reference_id: z.string().min(1).max(40).describe('A REF-, CMP- or TOK- id'),
    token_type: z.enum(retrieval.TOKEN_TYPES).optional().describe('One group of tokens; default all'),
    compact: z.boolean().optional().describe('Default true: most used values only. False adds every value and CSS custom properties'),
  },
  preview_references: {
    ids: z.array(z.string().max(40)).max(20).optional().describe('Reference ids (REF-…) to preview. Leave out to find references by the fields below'),
    query: z.string().max(500).optional().describe('What you are looking for, in plain words'),
    category: z.string().max(60).optional().describe('A part you want, e.g. hero, pricing, forms: references with that part come first, and the part is named in matches'),
    design_world: z.string().max(60).optional().describe('Design world slug'),
    industry: z.string().max(60).optional().describe('Industry slug'),
    limit: z.number().int().min(1).max(20).optional().describe('How many references; default 5'),
    preview: z.enum(sections.PREVIEW_FORMATS).optional().describe('outline (default and lightest): a one-line look plus the section list. svg or html add a wireframe of page 1. none leaves out the look and the picture link'),
    max_tokens: z.number().int().min(200).max(50000).optional().describe('Drop the last references until the answer fits'),
  },
  get_sections: {
    ids: z.array(z.string().max(40)).min(1).max(30).describe('Section ids from preview_references: SEG-… for a part, REF-…:colour (or typography, spacing, shape, motion, layout, interactions, accessibility) for a style group'),
    detail: z.enum(['brief', 'full']).optional().describe('brief (default): what the part looks like and measures. full adds behaviour, guidance, content and pictures per width'),
    viewport: VIEWPORT.optional().describe('Only this width'),
    max_tokens: z.number().int().min(200).max(50000).optional().describe('Default 4000. Sections that do not fit are named in left_out with their size'),
  },
  search_discover: {
    query: z.string().max(200).optional().describe('Words that must all match the name, description or style note, e.g. "dark serif shop" or "3D agency"'),
    tag: z.string().max(60).optional().describe('One tag slug, e.g. lapa-ninja, httpster, one-page-love, portfolio, saas'),
    motion: z.boolean().optional().describe('True: only sites with real motion (3D, GSAP, Lottie, page transitions, smooth scrolling)'),
    limit: z.number().int().min(1).max(50).optional().describe('How many cards; default 10'),
    offset: z.number().int().min(0).max(100000).optional().describe('Skip this many cards, for the next page'),
    compact: z.boolean().optional().describe('Default true: name, link and style line only. False adds tags, credit, the share image link and the full style fields'),
  },
  search_premium: {
    need: z.string().max(300).optional().describe('What you need, in plain words, e.g. "scroll effect for a project list" or "playful footer"'),
    trigger: z.enum(['scroll', 'cursor', 'click', 'drag']).optional().describe('Only pieces moved by this input'),
    section: z.string().max(40).optional().describe('Page section: a canonical id (hero, about, story, product, gallery, project-list, news, services, features, how-it-works, menu, navigation, pricing, comparison, testimonials, team, contact, form, footer, faq, stats, locations, schedule, line-up, event, transition, fun) or a synonym (process, timetable, staff, get in touch)'),
    phone: z.enum(['light', 'medium', 'heavy']).optional().describe('Most phone work you accept: light keeps only light pieces'),
    pattern: z.string().max(40).optional().describe('Only pieces that use this Premium pattern (design idea), by id, e.g. one-in-focus, living-headline. Every result lists the pattern ids, with names and ideas'),
    type: z.string().max(40).optional().describe('Only pieces of this UI type, by id, e.g. card, list, menu, headline, hero-scene, gallery, product-showcase, pricing, testimonial, form-input. The catalogue lists every type with its count'),
    motion: z.enum(['calm', 'moderate', 'bold']).optional().describe('Only pieces of this motion level. calm: quiet, reads like a document (law, finance, health, public services, B2B); moderate: motion that supports content (restaurants, shops, studios); bold: big effects and 3D (nightlife, music, festivals, games, fashion launches). A need that names the business already ranks the fitting level first'),
    limit: z.number().int().min(1).max(100).optional().describe('Default 5'),
    offset: z.number().int().min(0).max(1000).optional().describe('Skip this many matches, for the next page; the answer gives next_offset'),
    samples: z.boolean().optional().describe('True: list the sample sites (whole example websites by industry, each with its motion level, visitor goal and the pieces it uses) instead of a search. With industry, every sample is ranked by fit to that business, closest first, each with fit and reason'),
    industry: z.string().max(80).optional().describe('A business word, e.g. restaurant, pub, car dealer, law firm: returns the best matching sample site in full (sections, pieces used, what to avoid) plus those pieces; with no sample for it, the pieces that fit the business'),
    design_skill: z.boolean().optional().describe('True: the design skill as Markdown instead of a search: the method to follow when you design a site with the library (purpose, motion level, theme, page plan, choosing and altering references, a critique checklist, credit). Read it first'),
    site_checklist: z.boolean().optional().describe('True: what a complete site needs, as Markdown instead of a search: the general checklist (every page, no dead links or href="#", forms and bookings that reach a confirmation, privacy, terms and 404 pages, contact and hours, per-page title and meta) and the pages and essentials per field. Add industry (e.g. salon, cafe, law firm, dental clinic) for one field. Run it before you call a site finished'),
    catalogue: z.boolean().optional().describe('True: the Premium catalogue as Markdown instead of a search: counts per type, section and pattern, every piece on one line, and how to choose. Read it first'),
    key: z.string().max(60).regex(/^[a-z0-9-]+$/).optional().describe('One piece by its key, e.g. record-wall: returns its full context as Markdown (guide, patterns, what happens, still frames, credit, looks and its own code) instead of a search'),
  },
  get_related_references: {
    reference_id: z.string().min(1).max(60).describe('The item to start from'),
    relationship_type: z.enum(retrieval.RELATIONSHIP_TYPES).optional().describe('Only one kind of link; default any'),
    limit: z.number().int().min(1).max(50).optional().describe('Default 10'),
  },
};

const drop = (o: Record<string, unknown>) => Object.fromEntries(Object.entries(o).filter(([, v]) => v !== undefined));

/** The handlers, kept apart from the MCP plumbing so they can be called and tested directly. */
export function toolHandlers(ctx: Ctx) {
  return {
    search_design: (a: Record<string, unknown>) => retrieval.searchDesign(ctx, drop(a)),
    get_design_reference: (a: Record<string, unknown>) => retrieval.getDesignReference(ctx, String(a.reference_id), a.detail_level ?? 2),
    get_component_reference: (a: Record<string, unknown>) => retrieval.getComponentReference(ctx, drop(a)),
    get_design_tokens: (a: Record<string, unknown>) => retrieval.getDesignTokens(ctx, drop(a)),
    get_related_references: (a: Record<string, unknown>) => retrieval.getRelatedReferences(ctx, drop(a)),
    preview_references: (a: Record<string, unknown>) => sections.previewReferences(ctx, drop(a)),
    get_sections: (a: Record<string, unknown>) => sections.getSections(ctx, drop(a)),
    search_premium: async (a: Record<string, unknown>) => {
      if (a.key !== undefined) {
        const text = premiumContext(String(a.key), { origin: ctx.config.publicBaseUrl });
        if (!text) throw notFound('Premium piece', String(a.key));
        return text;
      }
      if (a.design_skill === true) return premiumDesignSkillMarkdown({ origin: ctx.config.publicBaseUrl });
      if (a.site_checklist === true) return siteChecklistMarkdown({ origin: ctx.config.publicBaseUrl, field: typeof a.industry === 'string' ? a.industry : undefined });
      if (a.catalogue === true) return premiumCatalogueMarkdown({ origin: ctx.config.publicBaseUrl });
      const origin = ctx.config.publicBaseUrl;
      if (a.samples === true && typeof a.industry === 'string' && a.industry.trim()) {
        const ranked = rankPremiumSamples(a.industry);
        return { total: ranked.length, industry: a.industry.slice(0, 80), items: ranked.map((r, i) => ({ rank: i + 1, ...sampleSummary(r.sample, origin), fit: r.fit, score: r.score, reason: r.reason })),
          note: 'Every sample, closest to this industry first: fit says why (industry: the same business or kind; kin: a close kind of business; motion: only the motion level matches; none). Call search_premium with industry alone for the closest one in full, with its sections and pieces.' };
      }
      if (a.samples === true) {
        const items = premiumSamples().map((sm) => sampleSummary(sm, origin));
        return { total: items.length, items, note: items.length ? 'Whole example sites by industry. Call search_premium with industry for one in full, with its sections and pieces.' : 'No sample sites yet. Search pieces with a need that names the business, e.g. "website for a law firm".' };
      }
      if (typeof a.industry === 'string' && a.industry.trim()) {
        const best = findPremiumSamples(a.industry)[0];
        const pieceItem = (d: ReturnType<typeof searchPremium>[number]) => ({ key: d.key, title: d.title, motion: d.motion, types: d.types, summary: d.summary, interaction: d.interaction, guide: d.guide, url: d.url, credit: premiumCredit(d), credit_line: premiumCreditLine(d) });
        if (best) {
          const keys = new Set(best.pieces_used);
          const all = searchPremium('', { limit: 200 });
          return { sample: sampleDetail(best, origin), pieces: all.filter((d) => keys.has(d.key)).map(pieceItem), other_samples: findPremiumSamples(a.industry).slice(1).map((sm) => sampleSummary(sm, origin)),
            note: 'The sample closest to this industry, with every section (piece or plain) and the pieces it uses. Call search_premium with key for a piece\'s code.' };
        }
        const found = searchPremium(`website for a ${a.industry}`, { limit: Number(a.limit ?? 8) });
        const near = rankPremiumSamples(a.industry).find((r) => r.fit === 'industry' || r.fit === 'kin');
        return { sample: null, nearest_sample: near ? { ...sampleSummary(near.sample, origin), fit: near.fit, reason: near.reason } : null, pieces: found.map(pieceItem), total: found.total, motion_asked: found.motion_asked, suggest: found.suggest,
          note: `No sample site fits "${String(a.industry).slice(0, 80)}" yet (${premiumSamples().length} samples). These pieces fit the business, the fitting motion level first.` };
      }
      const browsing = !a.need && (a.pattern || a.type || a.motion);
      const found = searchPremium(String(a.need ?? ''), drop({ trigger: a.trigger, section: a.section, phone: a.phone, pattern: a.pattern, type: a.type, motion: a.motion, offset: a.offset, limit: a.limit ?? (browsing ? 100 : undefined) }) as any);
      const patterns = PREMIUM_PATTERNS.map((p) => ({ id: p.id, name: p.name, idea: p.idea }));
      const types = PREMIUM_TYPES.map((t) => ({ id: t.id, name: t.name }));
      return {
        total: found.total, shown: found.shown, weak_shown: found.weak_shown, offset: found.offset, next_offset: found.next_offset, more: found.more,
        types_asked: found.types_asked, sections_asked: found.sections_asked, motion_asked: found.motion_asked, unmatched_words: found.unmatched_words, suggest: found.suggest,
        items: found.map((d) => ({ key: d.key, title: d.title, motion: d.motion, types: d.types, section_ids: d.section_ids, weak: d.weak, why: d.why, summary: d.summary, interaction: d.interaction, layout_why: d.layout_why, guide: d.guide, url: d.url, credit: premiumCredit(d), credit_line: premiumCreditLine(d), steps: PREMIUM_STEPS[d.key] ?? [], frames: premiumFrames(d.key) })),
        patterns, types, motion_levels: PREMIUM_MOTION_LEVELS.map((m) => ({ id: m.id, what: m.what, suits: m.suits })),
        sections: premiumSectionIndex().map(({ id, name, count }) => ({ id, name, count })),
        note: 'Our own code. total counts only pieces that really fit (strong evidence for the main words of the need, or the filters alone); items with weak true are near misses shown after the fits when few fit, not counted; suggest (when few or none fit) names the nearest type, section and motion filters and the closest sample site: follow it rather than forcing a poor fit. section takes a canonical id from sections or a synonym. motion (calm, moderate, bold) should match the business. Call search_premium with catalogue true to see every piece with its types, or with key for one piece with its code, ready to rebuild. Each piece moves only with its trigger; nothing plays by itself. Add ?v=1..6 for other looks.',
      };
    },
    search_discover: async (a: Record<string, unknown>) => {
      const r = await listDiscover(ctx, drop({ query: a.query, tag: a.tag, motion: a.motion, limit: a.limit ?? 10, offset: a.offset ?? 0 }));
      const full = a.compact === false;
      return {
        total: r.total, offset: r.offset,
        items: r.items.map((c) => full
          ? { id: c.id, name: c.name, url: c.url, site: c.site, style: c.style, tags: c.tags.filter((t) => t !== 'link-out'), credit: c.credit, image: c.preview.image }
          : { id: c.id, name: c.name, url: c.url, style: c.style?.line ?? null }),
        note: 'Link-outs only: study the design on its own site; do not copy its code, text, images or fonts.',
      };
    },
  } satisfies Record<keyof typeof toolShapes, (a: Record<string, unknown>) => Promise<unknown>>;
}

const DESCRIPTIONS: Record<keyof typeof toolShapes, [string, string]> = {
  search_design: ['Search design references', 'Finds approved components, references, patterns, interactions, anti-patterns, token sets and design worlds. Returns small ranked cards (level 1). Start here.'],
  get_design_reference: ['Get a design reference', 'Opens one item at the detail you need. Use level 2 for visuals and the design summary, level 3 only when you will build from it.'],
  get_component_reference: ['Get a component to build from', 'A component with its pictures per width, measurements, states, behaviour and guidance, and its code where reuse is allowed: HTML, or a React component with code_format react.'],
  get_design_tokens: ['Get design tokens', 'Observed colours, typography, spacing, radii, shadows, borders, motion and breakpoints for a reference, component or token set.'],
  get_related_references: ['Get related references', 'Variations, alternatives and items from the same source or design world, as small cards.'],
  preview_references: ['Preview a set of references', 'Several references, each with a one-line look, a picture link and a list of its sections with their sizes. Start here when you want parts of designs.'],
  search_discover: ['Search Discover websites', 'Live websites we link to for inspiration, each with a one-line style note in our words (kind, theme, type, motion, mood). Search by words or a tag and page through them. Link only: nothing of the site is copied.'],
  search_premium: ['Search premium pieces by need', 'Our own premium pieces (calm, moderate and bold sections moved by scroll, cursor, click or drag). Read the design skill first: pass design_skill true for the method to follow (purpose, motion level, theme, page plan, altering references to the brief, a critique checklist, one-line credits). Pass site_checklist true (industry for one field) for what a complete site needs before you call it finished. Describe the need in plain words; each result has a when-to-use guide (use for, page sections, avoid when, phone cost, patterns) and a link to the working page. Pass pattern to browse one design idea; the answer lists every pattern with its idea. Each result has steps (what happens) and frames (still pictures). Pass key for the full context of one piece, with its code, as Markdown. Pass catalogue true first to see what the library holds: counts per type (cards, lists, menus…), section and pattern, and every piece on one line. Pass type to keep one kind of UI, section for where it goes (canonical ids, listed with counts in every answer), and motion (calm, moderate, bold) to match the business. Every answer says total (only pieces that really fit; near misses come after them marked weak and are not counted), shown and more, and offset pages through the rest; when few or none fit, suggest names the nearest type, section and motion filters and the closest sample site. Pass samples true for the sample sites by industry (with industry: ranked by fit, closest first, with the reason), or industry alone for the closest sample with its sections and pieces. Every piece carries credit_line, one short line for the page footer.'],
  get_sections: ['Get chosen sections', 'Only the sections you name, from one or many references, inside a token budget. Each part keeps observed facts apart from inferences.'],
};

export function createMcpServer(ctx: Ctx, info = { name: 'agent-design-library', version: '0.1.0' }): McpServer {
  const server = new McpServer(info, { instructions: SERVER_INSTRUCTIONS });
  const handlers = toolHandlers(ctx);
  for (const name of Object.keys(toolShapes) as (keyof typeof toolShapes)[]) {
    const [title, description] = DESCRIPTIONS[name];
    server.registerTool(name, { title, description, inputSchema: toolShapes[name], annotations: { title, ...READ_ONLY } }, async (args: any) => {
      try {
        const result = await handlers[name](args ?? {});
        return { content: [{ type: 'text' as const, text: typeof result === 'string' ? result : JSON.stringify(result) }] };
      } catch (e: any) {
        const msg = e instanceof DilError ? `${e.code}: ${e.message}`
          : e instanceof z.ZodError ? `bad_request: ${e.issues.map((i) => `${i.path.join('.')} ${i.message}`).join('; ')}`
          : 'internal: the library could not answer';
        return { isError: true, content: [{ type: 'text' as const, text: msg }] };
      }
    });
  }
  return server;
}
