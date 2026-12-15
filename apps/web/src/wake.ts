/**
 * Waking a sleeping server. On a free host (Render's free plan) the API stops after some idle minutes
 * and takes up to about a minute to start again. Meanwhile requests fail with 502/503/504, a network
 * error, or the host's own HTML "starting" page. This module retries safely and tells the page,
 * so people see "Waking up the server" instead of an error.
 *
 * Reads (GET/HEAD) are retried on any of those answers. A change (POST, PATCH, DELETE) is never sent
 * blind into a sleeping server: if the server has been quiet for a while it first waits for a health
 * check to pass, then sends the change once, and repeats it only when the answer shows it never
 * reached the API (the host's HTML page or a 503 with no API error body).
 */

export type FetchLike = (url: string, init?: RequestInit) => Promise<Response>;

export interface WakeOptions {
  fetch?: FetchLike;
  sleep?: (ms: number) => Promise<void>;
  now?: () => number;
  /** Give up after this long. Render takes up to about a minute; Vercel waits 120 s for a first byte. */
  maxWaitMs?: number;
  /** After this long with no answer from the server, check it is awake before sending a change. */
  idleMs?: number;
  healthUrl?: string;
}

type Listener = (waking: boolean) => void;
const listeners = new Set<Listener>();
let waking = false;
let lastOkAt: number | null = null;

export const isWaking = () => waking;
export function onWakingChange(fn: Listener): () => void {
  listeners.add(fn);
  return () => listeners.delete(fn);
}
function setWaking(v: boolean) {
  if (v === waking) return;
  waking = v;
  for (const fn of listeners) fn(v);
}

/** For tests: forget what the module saw. */
export function resetWakeState() { waking = false; lastOkAt = null; }

const DELAYS = [1000, 2000, 3000, 5000];
const sleepReal = (ms: number) => new Promise<void>((r) => setTimeout(r, ms));

/** True when the answer came from the host or proxy while the API was down, not from the API. */
export async function isWakeAnswer(res: Response, expectJson = true): Promise<boolean> {
  if (res.status === 502 || res.status === 504) return true;
  const type = res.headers.get('content-type') ?? '';
  if (res.status === 503) {
    // The API's own 503 (database not reachable yet) is JSON; the host's is not.
    if (!type.includes('json')) return true;
    try {
      const body = await res.clone().json();
      return body?.error?.code === 'unavailable';
    } catch { return true; }
  }
  // A 200 HTML page where JSON was expected is the host's "service is starting" page.
  return expectJson && res.ok && type.includes('text/html');
}

/** True only when the answer shows the request never reached the API: the host's own page. */
export function isHostPage(res: Response): boolean {
  const type = res.headers.get('content-type') ?? '';
  return (res.status === 503 && !type.includes('json')) || (res.ok && type.includes('text/html'));
}

function isRead(init?: RequestInit) {
  const m = (init?.method ?? 'GET').toUpperCase();
  return m === 'GET' || m === 'HEAD';
}

/** Waits until the health check passes, or throws after maxWaitMs. */
export async function ensureAwake(opts: WakeOptions = {}): Promise<void> {
  const f = opts.fetch ?? ((u, i) => fetch(u, i));
  const sleep = opts.sleep ?? sleepReal;
  const now = opts.now ?? Date.now;
  const idleMs = opts.idleMs ?? 10 * 60_000;
  if (lastOkAt !== null && now() - lastOkAt < idleMs) return;
  const url = opts.healthUrl ?? '/api/v1/health';
  const res = await fetchWithWake(url, { method: 'GET', headers: { accept: 'application/json' } }, { ...opts, fetch: f, sleep, now });
  if (!res.ok) throw new Error(`The server did not wake up (status ${res.status})`);
}

/**
 * fetch(), with retries while the server wakes. Returns the first real answer from the API, or the
 * last answer (or throws the last network error) once maxWaitMs has passed.
 */
export async function fetchWithWake(url: string, init: RequestInit = {}, opts: WakeOptions = {}): Promise<Response> {
  const f = opts.fetch ?? ((u, i) => fetch(u, i));
  const sleep = opts.sleep ?? sleepReal;
  const now = opts.now ?? Date.now;
  const maxWaitMs = opts.maxWaitMs ?? 150_000;
  const read = isRead(init);
  if (!read) await ensureAwake({ ...opts, fetch: f, sleep, now });

  const start = now();
  for (let attempt = 0; ; attempt++) {
    let res: Response | undefined;
    let err: unknown;
    try { res = await f(url, init); } catch (e) { err = e; }

    // A change that failed in transit, or timed out at the proxy, may have reached the API,
    // so it is repeated only when the host's own page answered.
    const retry = res ? (read ? await isWakeAnswer(res) : isHostPage(res)) : read;
    if (!retry) {
      if (res) {
        lastOkAt = now();
        setWaking(false);
        return res;
      }
      setWaking(false);
      throw err;
    }
    if (now() - start >= maxWaitMs) {
      setWaking(false);
      if (res) return res;
      throw err;
    }
    setWaking(true);
    await sleep(DELAYS[Math.min(attempt, DELAYS.length - 1)]);
  }
}
