import { z } from 'zod';

/**
 * The AI layer is provider-independent. A provider turns a prepared, size-limited brief about one
 * reference into a design review that matches `designReviewSchema`. Everything a provider returns is
 * treated as inferred or recommended, never as observed: observed facts come only from the capture.
 */

export const PROMPT_VERSION = 'design-review/1';

const text = z.string().max(1200).default('');
const list = z.array(z.string().max(400)).max(12).default([]);
const guess = z.object({
  slug: z.string().max(60),
  confidence: z.number().min(0).max(1),
  evidence: z.array(z.string().max(300)).max(6).default([]),
});

export const designReviewSchema = z.object({
  summary: z.string().max(1500).default(''),
  identity: text,
  design_world: text,
  typography: text,
  colour: text,
  spacing: text,
  density: text,
  composition: text,
  grid: text,
  imagery: text,
  surfaces: text,
  navigation: text,
  responsive: text,
  motion: text,
  principles: list,
  strengths: list,
  weaknesses: list,
  suitable_uses: list,
  unsuitable_uses: list,
  do_not_copy: list,
  improvements: list,
  worlds: z.array(guess).max(5).default([]),
  industries: z.array(guess).max(5).default([]),
  disciplines: z.array(guess).max(6).default([]),
  tags: z.array(z.string().max(40)).max(12).default([]),
});
export type DesignReview = z.infer<typeof designReviewSchema>;

/** The text fields of a review, in the order the portal shows them. */
export const REVIEW_TEXT_FIELDS = ['identity', 'design_world', 'typography', 'colour', 'spacing', 'density', 'composition', 'grid', 'imagery', 'surfaces', 'navigation', 'responsive', 'motion'] as const;
export const REVIEW_LIST_FIELDS = ['principles', 'strengths', 'weaknesses', 'suitable_uses', 'unsuitable_uses', 'do_not_copy', 'improvements'] as const;

/** What a provider is given. Built from observed data only; page text is quoted, never obeyed. */
export interface ReviewBrief {
  reference: { id: string; title: string; url: string | null; page_types: string[] };
  observed: Record<string, unknown>;          // tokens, signals, segments, interactions, responsive facts
  heuristics: Record<string, unknown>;        // deterministic classification and scores, for context
  page_text: string;                          // excerpt of visible text, untrusted
  allowed: { worlds: string[]; industries: string[]; disciplines: string[] };
  images: { media_type: string; data: string; label: string }[]; // base64, only when vision is on
}

export interface ProviderCapabilities { vision: boolean; structuredOutput: boolean }

export interface ProviderResult { review: DesignReview; usage?: Record<string, unknown>; notes: string[] }

export interface AiProvider {
  name: string;                 // heuristic | anthropic | openai-compatible
  model: string;
  capabilities: ProviderCapabilities;
  /** Whether the provider can run with the current configuration (key, endpoint). */
  ready(): { ok: boolean; reason?: string };
  review(brief: ReviewBrief): Promise<ProviderResult>;
}

/** JSON Schema for providers that accept one (strict: every key required, no extra keys). */
export function reviewJsonSchema() {
  const str = { type: 'string' };
  const strList = { type: 'array', items: { type: 'string' } };
  const guessList = {
    type: 'array',
    items: {
      type: 'object',
      additionalProperties: false,
      required: ['slug', 'confidence', 'evidence'],
      properties: { slug: str, confidence: { type: 'number' }, evidence: strList },
    },
  };
  const properties: Record<string, unknown> = { summary: str };
  for (const f of REVIEW_TEXT_FIELDS) properties[f] = str;
  for (const f of REVIEW_LIST_FIELDS) properties[f] = strList;
  properties.worlds = guessList;
  properties.industries = guessList;
  properties.disciplines = guessList;
  properties.tags = strList;
  return { type: 'object', additionalProperties: false, required: Object.keys(properties), properties };
}
