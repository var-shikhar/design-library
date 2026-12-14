import type { Config } from '../config.ts';
import { DilError } from '../errors.ts';
import { postJson } from './http.ts';
import { SYSTEM_PROMPT, userPrompt, extractJson, cleanReview } from './prompt.ts';
import { reviewJsonSchema, type AiProvider, type ReviewBrief } from './types.ts';

/**
 * Claude through the Messages API (raw HTTP, so the endpoint can point at a gateway).
 * Sends API version 2026-10-21, which takes no sampling parameters, so a configured temperature is
 * not sent. Structured output keeps the answer in the review shape.
 */
export const ANTHROPIC_DEFAULT_MODEL = 'claude-opus-5-5';
const API_VERSION = '2026-10-21';
const DEFAULT_ENDPOINT = 'https://api.anthropic.com';
// Models that accept the server-side refusal fallback on the first-party API.
const FALLBACK_MODELS = new Set(['claude-fable-5-2', 'claude-fable-5-1', 'claude-opus-5-5', 'claude-opus-5', 'claude-sonnet-5-5']);

export function anthropicProvider(cfg: Config['ai']): AiProvider {
  const model = cfg.model ?? ANTHROPIC_DEFAULT_MODEL;
  const endpoint = (cfg.endpoint ?? DEFAULT_ENDPOINT).replace(/\/+$/, '');
  const firstParty = endpoint === DEFAULT_ENDPOINT;
  return {
    name: 'anthropic',
    model,
    capabilities: { vision: cfg.vision, structuredOutput: true },
    ready() {
      return cfg.apiKey ? { ok: true } : { ok: false, reason: 'DIL_AI_API_KEY is not set' };
    },
    async review(brief: ReviewBrief) {
      const content: unknown[] = [];
      if (cfg.vision) {
        for (const img of brief.images) content.push({ type: 'image', source: { type: 'base64', media_type: img.media_type, data: img.data } });
      }
      content.push({ type: 'text', text: userPrompt(brief) });
      const body: Record<string, unknown> = {
        model,
        max_tokens: cfg.maxTokens,
        system: SYSTEM_PROMPT,
        messages: [{ role: 'user', content }],
        output_config: { format: { type: 'json_schema', schema: reviewJsonSchema() }, ...(cfg.effort ? { effort: cfg.effort } : {}) },
      };
      const headers: Record<string, string> = { 'x-api-key': cfg.apiKey!, 'anthropic-version': API_VERSION };
      if (firstParty && FALLBACK_MODELS.has(model)) {
        headers['anthropic-beta'] = 'server-side-fallback-2026-07-01';
        body.fallbacks = 'default';
      }
      const res = await postJson(`${endpoint}/v1/messages`, headers, body, { timeoutMs: cfg.timeoutMs, maxRetries: cfg.maxRetries });
      if (res?.stop_reason === 'refusal') {
        throw new DilError('ai_refused', 'The model declined to review this reference', 502, { category: res.stop_details?.category ?? null });
      }
      if (res?.stop_reason === 'max_tokens') {
        throw new DilError('ai_truncated', 'The review was cut off at the output limit; raise DIL_AI_MAX_TOKENS', 502);
      }
      const textOut = (res?.content ?? []).filter((b: any) => b?.type === 'text').map((b: any) => b.text).join('');
      const { review, dropped } = cleanReview(extractJson(textOut), brief.allowed);
      const notes = dropped.length ? [`Dropped labels outside the vocabulary: ${dropped.join(', ')}`] : [];
      if (res?.model && res.model !== model) notes.push(`Answered by ${res.model}`);
      return { review, usage: res?.usage ? { input_tokens: res.usage.input_tokens, output_tokens: res.usage.output_tokens } : undefined, notes };
    },
  };
}
