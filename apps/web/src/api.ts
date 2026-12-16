/** A small client for the library's REST API. Signed-in writes carry the CSRF token from sign-in.
 *  Calls wait and retry while a sleeping server wakes up (see wake.ts). */
import { fetchWithWake } from './wake.ts';

export class ApiError extends Error {
  constructor(public status: number, public code: string, message: string, public details?: unknown) { super(message); }
}

let csrf = '';
export const setCsrf = (t: string | undefined) => { csrf = t ?? ''; };

type Opts = { method?: string; body?: unknown; form?: FormData; query?: Record<string, unknown> };

export function qs(query: Record<string, unknown> = {}): string {
  const p = new URLSearchParams();
  for (const [k, v] of Object.entries(query)) {
    if (v === undefined || v === null || v === '') continue;
    p.set(k, Array.isArray(v) ? v.join(',') : String(v));
  }
  const s = p.toString();
  return s ? `?${s}` : '';
}

export async function api<T = any>(path: string, opts: Opts = {}): Promise<T> {
  const method = opts.method ?? (opts.body || opts.form ? 'POST' : 'GET');
  const headers: Record<string, string> = { accept: 'application/json' };
  if (method !== 'GET' && csrf) headers['x-csrf-token'] = csrf;
  let body: BodyInit | undefined;
  if (opts.form) body = opts.form;
  else if (opts.body !== undefined) { headers['content-type'] = 'application/json'; body = JSON.stringify(opts.body); }
  const res = await fetchWithWake(`/api/v1${path}${qs(opts.query)}`, { method, headers, body, credentials: 'same-origin' });
  const text = await res.text();
  let data: any = null;
  try { data = text ? JSON.parse(text) : null; } catch {
    throw new ApiError(res.status || 502, 'unavailable', 'The server is not answering yet. Please try again in a minute.');
  }
  if (!res.ok) {
    const e = data?.error ?? {};
    throw new ApiError(res.status, e.code ?? 'error', e.message ?? `Request failed (${res.status})`, e.details);
  }
  return data as T;
}

export interface Workspace { id: string; name: string; slug?: string; plan: string; is_library?: boolean; suspended?: boolean; role?: string }
export interface User {
  id: string; email?: string; name?: string | null; role: 'reader' | 'agent' | 'curator' | 'admin'; kind: string;
  owner?: boolean; email_verified?: boolean; workspace?: Workspace; workspaces?: Workspace[];
}
export const LIBRARY_ID = 'WSP-0001';
/** The library's own team (or the owner) edits the shared vocabulary and sees the shared work queue. */
export const libraryTeam = (u: User | null) => !!u && (!!u.owner || (u.workspace?.id === LIBRARY_ID && atLeast(u, 'curator')));
export interface Card {
  id: string; type: string; name: string; category?: string; world?: string; description?: string;
  thumbnail_url?: string; relevance?: number; status?: string; sample?: boolean; why?: string[]; has_code?: boolean;
  styling?: 'css' | 'tailwind'; difficulty?: 'simple' | 'intermediate' | 'advanced'; preview?: { layout?: string; background?: string };
}
export interface SearchResult { items: Card[]; total: number; next_offset: number | null; approved_only: boolean; truncated?: boolean }

export const ROLE_ORDER = ['reader', 'agent', 'curator', 'admin'] as const;
export const atLeast = (u: User | null, role: (typeof ROLE_ORDER)[number]) => !!u && ROLE_ORDER.indexOf(u.role) >= ROLE_ORDER.indexOf(role);

/** Media links from the API are absolute (agents need that). In the portal, load them from this origin
 *  so the page's image policy allows them whatever public address the server was configured with. */
export function mediaSrc(u: string | null | undefined): string | undefined {
  if (!u) return undefined;
  const i = u.indexOf('/media/');
  return i >= 0 ? u.slice(i) : u;
}
