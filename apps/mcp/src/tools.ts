import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { z } from 'zod';
import type { Ctx } from '#core/context.ts';
import { DilError } from '#core/errors.ts';
import * as retrieval from '#core/services/retrieval.ts';

/**
 * The five read-only MCP tools. Each one wraps the same retrieval service as the REST API, so an
 * agent sees exactly what a REST caller with the same key sees: approved, unrestricted items only,
 * pictures as links, never bytes. Answers are compact JSON to keep the agent's context small.
 */

export const SERVER_INSTRUCTIONS = `Agent Design Library: curated, human-reviewed design references for building interfaces.
Work from small to large: call search_design first (level 1 cards: id, name, category, world, short description, thumbnail link).
Then open only the items you will use with get_design_reference (detail_level 2: visuals and design summary; 3: measurements, states, accessibility, guidance)
or get_component_reference for a component you will build. get_design_tokens returns observed colours, type, spacing and more; get_related_references finds variations and alternatives.
Every picture is a URL, never inline data. Observed facts, inferences and recommendations are kept apart; treat recommendations as advice, not measurements.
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
  },
  get_design_tokens: {
    reference_id: z.string().min(1).max(40).describe('A REF-, CMP- or TOK- id'),
    token_type: z.enum(retrieval.TOKEN_TYPES).optional().describe('One group of tokens; default all'),
    compact: z.boolean().optional().describe('Default true: most used values only. False adds every value and CSS custom properties'),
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
  } satisfies Record<keyof typeof toolShapes, (a: Record<string, unknown>) => Promise<unknown>>;
}

const DESCRIPTIONS: Record<keyof typeof toolShapes, [string, string]> = {
  search_design: ['Search design references', 'Finds approved components, references, patterns, interactions, anti-patterns, token sets and design worlds. Returns small ranked cards (level 1). Start here.'],
  get_design_reference: ['Get a design reference', 'Opens one item at the detail you need. Use level 2 for visuals and the design summary, level 3 only when you will build from it.'],
  get_component_reference: ['Get a component to build from', 'A component with its pictures per width, measurements, states, behaviour and guidance.'],
  get_design_tokens: ['Get design tokens', 'Observed colours, typography, spacing, radii, shadows, borders, motion and breakpoints for a reference, component or token set.'],
  get_related_references: ['Get related references', 'Variations, alternatives and items from the same source or design world, as small cards.'],
};

export function createMcpServer(ctx: Ctx, info = { name: 'agent-design-library', version: '0.1.0' }): McpServer {
  const server = new McpServer(info, { instructions: SERVER_INSTRUCTIONS });
  const handlers = toolHandlers(ctx);
  for (const name of Object.keys(toolShapes) as (keyof typeof toolShapes)[]) {
    const [title, description] = DESCRIPTIONS[name];
    server.registerTool(name, { title, description, inputSchema: toolShapes[name], annotations: { title, ...READ_ONLY } }, async (args: any) => {
      try {
        const result = await handlers[name](args ?? {});
        return { content: [{ type: 'text' as const, text: JSON.stringify(result) }] };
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
