import type { Ctx } from '../context.ts';
import type { Config } from '../config.ts';
import { DilError } from '../errors.ts';
import { one } from '../db/index.ts';
import { sha256 } from '../storage/index.ts';
import { anthropicProvider } from './anthropic.ts';
import { openAiCompatibleProvider } from './openai.ts';
import { PROMPT_VERSION, type AiProvider, type DesignReview, type ReviewBrief } from './types.ts';

export * from './types.ts';

export const PROVIDERS = ['heuristic', 'anthropic', 'openai-compatible'] as const;

/** The configured language-model provider, or null when analysis runs on heuristics alone. */
export function createProvider(cfg: Config['ai']): AiProvider | null {
  switch (cfg.provider) {
    case 'heuristic':
    case 'none':
    case '':
      return null;
    case 'anthropic':
      return anthropicProvider(cfg);
    case 'openai':
    case 'openai-compatible':
      return openAiCompatibleProvider(cfg);
    default:
      throw new DilError('bad_config', `Unknown AI provider "${cfg.provider}". Use one of: ${PROVIDERS.join(', ')}`, 500);
  }
}

export function describeProvider(cfg: Config['ai']) {
  const p = createProvider(cfg);
  if (!p) return { provider: 'heuristic', model: 'rules', ready: true, vision: false };
  const r = p.ready();
  return { provider: p.name, model: p.model, ready: r.ok, reason: r.reason ?? null, vision: p.capabilities.vision, endpoint: cfg.endpoint ?? null };
}

export interface ReviewOutcome {
  review: DesignReview;
  provider: string;
  model: string;
  cached: boolean;
  input_hash: string;
  notes: string[];
  fallback: boolean;          // true when a configured provider failed and the heuristic review was used
  error?: { code: string; message: string };
  usage?: Record<string, unknown>;
}

/**
 * Runs the design review. Results are cached by provider, model, prompt version and the exact brief,
 * so re-running analysis on an unchanged reference costs nothing. A provider failure never fails the
 * import: the heuristic review is kept and the failure is recorded.
 */
export async function runReview(ctx: Ctx, brief: ReviewBrief, draft: DesignReview, provider = createProvider(ctx.config.ai)): Promise<ReviewOutcome> {
  const inputHash = sha256(Buffer.from(JSON.stringify({ v: PROMPT_VERSION, b: { ...brief, images: brief.images.map((i) => sha256(Buffer.from(i.data))) } })));
  if (!provider) return { review: draft, provider: 'heuristic', model: 'rules', cached: false, input_hash: inputHash, notes: [], fallback: false };
  const ready = provider.ready();
  if (!ready.ok) {
    return { review: draft, provider: provider.name, model: provider.model, cached: false, input_hash: inputHash, fallback: true, notes: [`AI review skipped: ${ready.reason}`], error: { code: 'ai_not_configured', message: ready.reason ?? 'not configured' } };
  }
  const key = sha256(Buffer.from(`${provider.name}|${provider.model}|${PROMPT_VERSION}|${provider.capabilities.vision}|${inputHash}`));
  const hit = await one(ctx.db, 'SELECT result FROM ai_cache WHERE key=$1', [key]);
  if (hit) return { review: hit.result.review, provider: provider.name, model: provider.model, cached: true, input_hash: inputHash, notes: hit.result.notes ?? [], fallback: false, usage: hit.result.usage };
  try {
    const r = await provider.review(brief);
    await ctx.db.query(
      `INSERT INTO ai_cache (key, provider, model, task, result) VALUES ($1,$2,$3,'design_review',$4) ON CONFLICT (key) DO UPDATE SET result=EXCLUDED.result, created_at=now()`,
      [key, provider.name, provider.model, JSON.stringify({ review: r.review, notes: r.notes, usage: r.usage ?? null })]);
    return { review: r.review, provider: provider.name, model: provider.model, cached: false, input_hash: inputHash, notes: r.notes, fallback: false, usage: r.usage };
  } catch (e) {
    const err = e instanceof DilError ? { code: e.code, message: e.message } : { code: 'ai_failed', message: e instanceof Error ? e.message : String(e) };
    return { review: draft, provider: provider.name, model: provider.model, cached: false, input_hash: inputHash, fallback: true, notes: [`AI review failed, kept the rule-based review: ${err.message}`], error: err };
  }
}
