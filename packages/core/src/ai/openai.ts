import type { Config } from '../config.ts';
import { DilError } from '../errors.ts';
import { postJson } from './http.ts';
import { SYSTEM_PROMPT, userPrompt, extractJson, cleanReview } from './prompt.ts';
import type { AiProvider, ReviewBrief } from './types.ts';

/**
 * Any server that speaks the common /chat/completions format: hosted gateways, vLLM, Ollama,
 * LM Studio and similar. The endpoint is the base URL up to and including /v1.
 * JSON mode is requested; if the server rejects that option, the call is repeated without it.
 */
export function openAiCompatibleProvider(cfg: Config['ai']): AiProvider {
  const endpoint = (cfg.endpoint ?? '').replace(/\/+$/, '');
  const model = cfg.model ?? '';
  return {
    name: 'openai-compatible',
    model,
    capabilities: { vision: cfg.vision, structuredOutput: false },
    ready() {
      if (!endpoint) return { ok: false, reason: 'DIL_AI_ENDPOINT is not set' };
      if (!model) return { ok: false, reason: 'DIL_AI_MODEL is not set' };
      return { ok: true };
    },
    async review(brief: ReviewBrief) {
      const text = userPrompt(brief);
      const content = cfg.vision && brief.images.length
        ? [{ type: 'text', text }, ...brief.images.map((i) => ({ type: 'image_url', image_url: { url: `data:${i.media_type};base64,${i.data}` } }))]
        : text;
      const body: Record<string, unknown> = {
        model,
        max_tokens: cfg.maxTokens,
        messages: [{ role: 'system', content: SYSTEM_PROMPT }, { role: 'user', content }],
        response_format: { type: 'json_object' },
      };
      if (cfg.temperature !== undefined) body.temperature = cfg.temperature;
      const headers: Record<string, string> = cfg.apiKey ? { authorization: `Bearer ${cfg.apiKey}` } : {};
      const opts = { timeoutMs: cfg.timeoutMs, maxRetries: cfg.maxRetries };
      const notes: string[] = [];
      let res: any;
      try {
        res = await postJson(`${endpoint}/chat/completions`, headers, body, opts);
      } catch (e) {
        const st = e instanceof DilError ? (e.details as any)?.status : undefined;
        if (st !== 400 && st !== 422) throw e;
        delete body.response_format;
        notes.push('The server did not accept JSON mode; asked for JSON in the prompt instead');
        res = await postJson(`${endpoint}/chat/completions`, headers, body, opts);
      }
      const choice = res?.choices?.[0];
      if (choice?.finish_reason === 'length') throw new DilError('ai_truncated', 'The review was cut off at the output limit; raise DIL_AI_MAX_TOKENS', 502);
      const raw = typeof choice?.message?.content === 'string'
        ? choice.message.content
        : (choice?.message?.content ?? []).map((p: any) => p?.text ?? '').join('');
      const { review, dropped } = cleanReview(extractJson(raw), brief.allowed);
      if (dropped.length) notes.push(`Dropped labels outside the vocabulary: ${dropped.join(', ')}`);
      return { review, usage: res?.usage ? { input_tokens: res.usage.prompt_tokens, output_tokens: res.usage.completion_tokens } : undefined, notes };
    },
  };
}
