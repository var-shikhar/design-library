import { DilError } from '../errors.ts';

/**
 * One JSON POST with a timeout and a small number of retries. Retries only what another try can fix:
 * network errors, timeouts, 408, 409, 429 and 5xx. The API key travels only in the headers given here.
 */
export interface PostOptions { timeoutMs: number; maxRetries: number; retryBaseMs?: number }

const RETRY_STATUS = new Set([408, 409, 429, 500, 502, 503, 504, 529]);
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

export async function postJson(url: string, headers: Record<string, string>, body: unknown, o: PostOptions): Promise<any> {
  const base = o.retryBaseMs ?? 1000;
  let lastErr: unknown;
  for (let attempt = 0; attempt <= o.maxRetries; attempt++) {
    if (attempt > 0) await sleep(Math.min(base * 2 ** (attempt - 1), 30_000));
    const ac = new AbortController();
    const timer = setTimeout(() => ac.abort(), o.timeoutMs);
    try {
      const res = await fetch(url, { method: 'POST', headers: { 'content-type': 'application/json', ...headers }, body: JSON.stringify(body), signal: ac.signal });
      const raw = await res.text();
      if (res.ok) {
        try { return JSON.parse(raw); } catch { throw new DilError('ai_bad_response', 'The AI provider returned something that is not JSON', 502); }
      }
      const detail = { status: res.status, body: raw.slice(0, 500) };
      lastErr = new DilError(res.status === 401 || res.status === 403 ? 'ai_auth' : 'ai_http', `The AI provider answered ${res.status}`, 502, detail);
      if (!RETRY_STATUS.has(res.status)) throw lastErr;
      const after = Number(res.headers.get('retry-after'));
      if (after > 0 && after <= 30) await sleep(after * 1000);
    } catch (e) {
      if (e instanceof DilError && !(e.details as any)?.status) throw e;           // a final, non-HTTP error
      if (e instanceof DilError && !RETRY_STATUS.has((e.details as any).status)) throw e;
      lastErr = (e as any)?.name === 'AbortError'
        ? new DilError('ai_timeout', `The AI provider did not answer within ${Math.round(o.timeoutMs / 1000)}s`, 504)
        : e instanceof DilError ? e : new DilError('ai_unreachable', `The AI provider could not be reached: ${(e as Error)?.message ?? e}`, 502);
    } finally {
      clearTimeout(timer);
    }
  }
  throw lastErr;
}
