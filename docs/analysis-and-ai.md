# Analysis and the AI layer

Every capture import runs two analysis stages after `capture`. Turn both off for an import with `"analyse": false`.

1. **analyse** (deterministic, no network): segments each page, extracts design tokens into an observed
   token set, splits interactions into observed, supplied and inferred, checks accessibility, suggests
   worlds, industries, disciplines and page types, and computes quality scores.
2. **ai_review**: writes the design review. With no model configured it is built from the measurements.
   With a model configured, the answer is validated, cut to the schema's limits and kept to the library's
   vocabulary. A model failure never fails the import: the rule-based review is kept and the error is recorded.

Results go to `references.analysis` (`observed`, `inferred`, `review`, `recommended`, `ai`), `references.scores`
and `references.quality`. Suggestions never change the curated fields (worlds, industries, disciplines, tags),
and scores never change the review status. A curated `summary` is never replaced. Re-analysis keeps any page
whose segments a curator has corrected.

## Configuration

| Variable | Default | Meaning |
|---|---|---|
| `DIL_AI_PROVIDER` | `heuristic` | `heuristic`, `anthropic` or `openai-compatible` |
| `DIL_AI_MODEL` | `claude-opus-5-5` for Anthropic | Model id; required for OpenAI-compatible servers |
| `DIL_AI_ENDPOINT` | `https://api.anthropic.com` for Anthropic | Base URL; for OpenAI-compatible servers include `/v1` |
| `DIL_AI_API_KEY` | none | Sent only in the request header; never stored or shown |
| `DIL_AI_VISION` | `false` | Send up to `DIL_AI_MAX_IMAGES` screenshots of the first page |
| `DIL_AI_MAX_TOKENS` | `16000` | Output limit for the review |
| `DIL_AI_EFFORT` | none | Anthropic effort level (`low` to `max`) |
| `DIL_AI_TEMPERATURE` | none | OpenAI-compatible only; Anthropic's current API version rejects it |
| `DIL_AI_TIMEOUT_MS` | `180000` | Per request |
| `DIL_AI_MAX_RETRIES` | `2` | Retries for network errors, 408, 409, 429 and 5xx |

Anthropic requests use API version `2026-10-21` and structured output (`output_config.format`). On the
first-party endpoint, models that support it also get server-side refusal fallbacks (`fallbacks: "default"`).
Answers are cached in `ai_cache` by provider, model, prompt version and the exact input, so re-running an
unchanged reference costs nothing.

Page text is passed to the model as quoted, untrusted content. Interactions the model mentions are never
recorded as observed.

## Commands

    npm run cli -- ai-status              # provider in effect, never the key
    npm run cli -- analyse REF-0001       # queue analysis and review again
    npm run cli -- analyse REF-0001 --no-review
