import { isIP, BlockList } from 'node:net';
import { lookup as dnsLookup } from 'node:dns';
import http from 'node:http';
import https from 'node:https';
import { DilError } from '../errors.ts';

/**
 * SSRF protection for everything the importer fetches.
 * - only http/https, no credentials in URLs, default ports only unless allowed
 * - every resolved address is checked at connect time (blocks DNS rebinding)
 * - private, loopback, link-local, CGNAT, multicast and cloud-metadata ranges are blocked
 * - redirects are followed manually and each hop is re-validated
 * - body size and total time are capped
 */

const blocked = new BlockList();
for (const [net, prefix] of [
  ['0.0.0.0', 8], ['10.0.0.0', 8], ['100.64.0.0', 10], ['127.0.0.0', 8], ['169.254.0.0', 16],
  ['172.16.0.0', 12], ['192.0.0.0', 24], ['192.0.2.0', 24], ['192.88.99.0', 24], ['192.168.0.0', 16],
  ['198.18.0.0', 15], ['198.51.100.0', 24], ['203.0.113.0', 24], ['224.0.0.0', 4], ['240.0.0.0', 4],
] as const) blocked.addSubnet(net, prefix, 'ipv4');
for (const [net, prefix] of [
  ['::', 128], ['::1', 128], ['fc00::', 7], ['fe80::', 10], ['ff00::', 8], ['64:ff9b::', 96], ['2001:db8::', 32], ['100::', 64],
] as const) blocked.addSubnet(net, prefix, 'ipv6');

const METADATA_HOSTS = new Set(['metadata.google.internal', 'metadata', 'instance-data', 'instance-data.ec2.internal']);

export interface NetPolicy {
  allowPrivateHosts: string[]; // explicit allow list (tests / local fixtures only)
  timeoutMs: number;
  maxBytes: number;
  maxRedirects: number;
}

export function isBlockedAddress(ip: string): boolean {
  const family = isIP(ip);
  if (family === 0) return true;
  if (family === 6) {
    const lower = ip.toLowerCase();
    // IPv4-mapped (::ffff:a.b.c.d) inherits the IPv4 verdict
    const mapped = lower.match(/^::ffff:(\d+\.\d+\.\d+\.\d+)$/);
    if (mapped) return isBlockedAddress(mapped[1]);
    if (lower === 'fd00:ec2::254') return true; // AWS IMDS over IPv6
    return blocked.check(ip, 'ipv6');
  }
  return blocked.check(ip, 'ipv4');
}

export function normalizeUrl(input: string): string {
  const u = new URL(input);
  u.hash = '';
  u.hostname = u.hostname.toLowerCase();
  if ((u.protocol === 'http:' && u.port === '80') || (u.protocol === 'https:' && u.port === '443')) u.port = '';
  const params = [...u.searchParams.entries()].filter(([k]) => !/^utm_|^fbclid$|^gclid$/.test(k)).sort(([a], [b]) => a.localeCompare(b));
  u.search = params.length ? '?' + new URLSearchParams(params).toString() : '';
  if (u.pathname !== '/' && u.pathname.endsWith('/')) u.pathname = u.pathname.slice(0, -1);
  return u.toString();
}

/** Syntactic checks that need no network. Throws DilError('invalid_url'|'blocked_url'). */
export function validateUrl(input: string, policy: Pick<NetPolicy, 'allowPrivateHosts'>): URL {
  let u: URL;
  try {
    u = new URL(String(input).trim());
  } catch {
    throw new DilError('invalid_url', `Not a valid URL: ${String(input).slice(0, 200)}`);
  }
  if (u.protocol !== 'http:' && u.protocol !== 'https:') throw new DilError('blocked_url', `Only http and https URLs can be imported (got ${u.protocol})`);
  if (u.username || u.password) throw new DilError('blocked_url', 'URLs with embedded credentials are not accepted');
  const host = u.hostname.replace(/^\[|\]$/g, '').toLowerCase();
  const allowed = policy.allowPrivateHosts.includes(host);
  if (!allowed) {
    if (METADATA_HOSTS.has(host) || host.endsWith('.internal') || host === 'localhost' || host.endsWith('.localhost')) {
      throw new DilError('blocked_url', `Host ${host} is internal and cannot be imported`);
    }
    if (isIP(host) && isBlockedAddress(host)) throw new DilError('blocked_url', `Address ${host} is private or reserved and cannot be imported`);
    if (u.port && !['80', '443', '8080', '8443'].includes(u.port)) throw new DilError('blocked_url', `Port ${u.port} is not allowed`);
  }
  return u;
}

function guardedLookup(policy: NetPolicy, host: string) {
  return (hostname: string, options: any, cb: any) => {
    dnsLookup(hostname, { ...options, all: true }, (err, addresses: any) => {
      if (err) return cb(err);
      const list = (Array.isArray(addresses) ? addresses : [{ address: addresses, family: options.family }]) as { address: string; family: number }[];
      const allowed = policy.allowPrivateHosts.includes(host);
      const bad = list.find((a) => isBlockedAddress(a.address));
      if (bad && !allowed) return cb(new DilError('blocked_url', `${hostname} resolves to a private or reserved address`));
      if (options.all) return cb(null, list);
      cb(null, list[0].address, list[0].family);
    });
  };
}

export interface SafeResponse {
  url: string;
  status: number;
  headers: Record<string, string>;
  body: Buffer;
  redirects: string[];
}

function requestOnce(u: URL, policy: NetPolicy, signal: AbortSignal): Promise<{ status: number; headers: http.IncomingHttpHeaders; body: Buffer }> {
  return new Promise((resolvePromise, reject) => {
    const mod = u.protocol === 'https:' ? https : http;
    const host = u.hostname.replace(/^\[|\]$/g, '').toLowerCase();
    const req = mod.request(u, {
      method: 'GET',
      lookup: guardedLookup(policy, host) as any,
      headers: { 'user-agent': 'DesignIntelligenceLibrary/0.1 (+inspection)', accept: 'text/html,application/xhtml+xml,application/xml,text/css,*/*;q=0.5' },
      signal,
    }, (res) => {
      const chunks: Buffer[] = [];
      let size = 0;
      res.on('data', (c: Buffer) => {
        size += c.length;
        if (size > policy.maxBytes) {
          req.destroy(new DilError('too_large', `Response exceeded ${policy.maxBytes} bytes`));
          return;
        }
        chunks.push(c);
      });
      res.on('end', () => resolvePromise({ status: res.statusCode ?? 0, headers: res.headers, body: Buffer.concat(chunks) }));
      res.on('error', reject);
    });
    // Literal IPs skip DNS, so check them here too.
    if (isIP(host) && isBlockedAddress(host) && !policy.allowPrivateHosts.includes(host)) {
      req.destroy(new DilError('blocked_url', `Address ${host} is private or reserved`));
      return;
    }
    req.on('error', reject);
    req.end();
  });
}

export async function safeFetch(input: string, policy: NetPolicy): Promise<SafeResponse> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), policy.timeoutMs);
  const redirects: string[] = [];
  try {
    let current = validateUrl(input, policy);
    for (let hop = 0; ; hop++) {
      let res;
      try {
        res = await requestOnce(current, policy, controller.signal);
      } catch (e: any) {
        if (e instanceof DilError) throw e;
        if (controller.signal.aborted) throw new DilError('timeout', `Fetching ${current} took longer than ${policy.timeoutMs} ms`);
        throw new DilError('fetch_failed', `Could not fetch ${current}: ${e.code ?? e.message}`);
      }
      if (res.status >= 300 && res.status < 400 && res.headers.location) {
        if (hop >= policy.maxRedirects) throw new DilError('too_many_redirects', `More than ${policy.maxRedirects} redirects`);
        const next = new URL(res.headers.location, current);
        redirects.push(next.toString());
        current = validateUrl(next.toString(), policy);
        continue;
      }
      const headers: Record<string, string> = {};
      for (const [k, v] of Object.entries(res.headers)) if (v !== undefined) headers[k] = Array.isArray(v) ? v.join(', ') : String(v);
      return { url: current.toString(), status: res.status, headers, body: res.body, redirects };
    }
  } finally {
    clearTimeout(timer);
  }
}

/** Token-bucket rate limiter, used per host by the importer and per key by the API. */
export class RateLimiter {
  capacity: number;
  refillPerSec: number;
  buckets = new Map<string, { tokens: number; at: number }>();
  constructor(capacity: number, refillPerSec: number) {
    this.capacity = capacity;
    this.refillPerSec = refillPerSec;
  }
  take(key: string, now = Date.now()): boolean {
    const b = this.buckets.get(key) ?? { tokens: this.capacity, at: now };
    b.tokens = Math.min(this.capacity, b.tokens + ((now - b.at) / 1000) * this.refillPerSec);
    b.at = now;
    const ok = b.tokens >= 1;
    if (ok) b.tokens -= 1;
    this.buckets.set(key, b);
    return ok;
  }
}
