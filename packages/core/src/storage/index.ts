import { mkdir, readFile, writeFile, stat, rm } from 'node:fs/promises';
import { dirname, join, resolve, sep } from 'node:path';
import { createHash, createHmac } from 'node:crypto';
import type { Config, S3Settings } from '../config.ts';

/** Object storage. Keys are logical paths such as `components/CMP-0001/implementation/Hero.tsx`. */
export interface Storage {
  put(key: string, body: Buffer | string, mediaType: string): Promise<{ key: string; size: number; sha256: string }>;
  get(key: string): Promise<Buffer>;
  exists(key: string): Promise<boolean>;
  remove(key: string): Promise<void>;
  describe(): string;
}

export function sha256(b: Buffer | string): string {
  return createHash('sha256').update(b).digest('hex');
}

export function assertSafeKey(key: string): string {
  if (!key || key.startsWith('/') || key.includes('\\') || key.split('/').some((p) => p === '..' || p === '' || p === '.')) {
    throw new Error(`Unsafe storage key: ${key}`);
  }
  return key;
}

export class LocalStorage implements Storage {
  root: string;
  constructor(root: string) {
    this.root = resolve(root);
  }
  private path(key: string): string {
    const p = resolve(join(this.root, assertSafeKey(key)));
    if (!p.startsWith(this.root + sep)) throw new Error(`Key escapes storage root: ${key}`);
    return p;
  }
  async put(key: string, body: Buffer | string, _mediaType: string) {
    const buf = typeof body === 'string' ? Buffer.from(body) : body;
    const p = this.path(key);
    await mkdir(dirname(p), { recursive: true });
    await writeFile(p, buf);
    return { key, size: buf.length, sha256: sha256(buf) };
  }
  async get(key: string) {
    return readFile(this.path(key));
  }
  async exists(key: string) {
    try {
      await stat(this.path(key));
      return true;
    } catch {
      return false;
    }
  }
  async remove(key: string) {
    await rm(this.path(key), { force: true });
  }
  describe() {
    return `local:${this.root}`;
  }
}

/** RFC 3986 encoding, as SigV4 wants it: encodeURIComponent leaves !'()* alone, S3 does not. */
export function s3Encode(segment: string): string {
  return encodeURIComponent(segment).replace(/[!'()*]/g, (c) => '%' + c.charCodeAt(0).toString(16).toUpperCase());
}

/**
 * Minimal S3-protocol client (AWS Signature V4, path-style URLs, signed payloads) with no SDK
 * dependency. The free hosted options (Cloudflare R2, Backblaze B2, Supabase Storage) and
 * self-hosted stores all speak this protocol; config.ts builds their endpoints.
 */
export class S3Storage implements Storage {
  cfg: S3Settings;
  fetchImpl: typeof fetch;
  label: string;
  timeoutMs: number;
  constructor(cfg: S3Settings, fetchImpl: typeof fetch = fetch, label = 's3', timeoutMs = 30_000) {
    if (!/^[A-Za-z0-9._-]+$/.test(cfg.bucket)) throw new Error(`Storage bucket name "${cfg.bucket}" is not valid`);
    this.cfg = cfg;
    this.fetchImpl = fetchImpl;
    this.label = label;
    this.timeoutMs = timeoutMs;
  }
  url(key: string) {
    const base = this.cfg.endpoint.replace(/\/+$/, '');
    const path = assertSafeKey(key).split('/').map(s3Encode).join('/');
    return `${base}/${s3Encode(this.cfg.bucket)}/${path}`;
  }
  sign(method: string, url: string, body: Buffer, mediaType?: string, now = new Date()) {
    const u = new URL(url);
    const amzDate = now.toISOString().replace(/[:-]|\.\d{3}/g, '');
    const date = amzDate.slice(0, 8);
    const payloadHash = sha256(body);
    const headers: Record<string, string> = { host: u.host, 'x-amz-content-sha256': payloadHash, 'x-amz-date': amzDate };
    if (mediaType) headers['content-type'] = mediaType;
    const names = Object.keys(headers).sort();
    const canonical = [method, u.pathname, u.searchParams.toString(), names.map((n) => `${n}:${headers[n]}\n`).join(''), names.join(';'), payloadHash].join('\n');
    const scope = `${date}/${this.cfg.region}/s3/aws4_request`;
    const toSign = ['AWS4-HMAC-SHA256', amzDate, scope, sha256(canonical)].join('\n');
    const h = (k: Buffer | string, d: string) => createHmac('sha256', k).update(d).digest();
    const kSigning = h(h(h(h('AWS4' + this.cfg.secretAccessKey, date), this.cfg.region), 's3'), 'aws4_request');
    const signature = createHmac('sha256', kSigning).update(toSign).digest('hex');
    headers.authorization = `AWS4-HMAC-SHA256 Credential=${this.cfg.accessKeyId}/${scope}, SignedHeaders=${names.join(';')}, Signature=${signature}`;
    delete headers.host;
    return headers;
  }
  private async send(method: string, key: string, body?: Buffer, mediaType?: string) {
    const url = this.url(key);
    const payload = body ?? Buffer.alloc(0);
    return this.fetchImpl(url, {
      method,
      headers: this.sign(method, url, payload, mediaType),
      body: body ? new Uint8Array(body) : undefined,
      signal: AbortSignal.timeout(this.timeoutMs),
    });
  }
  private async fail(op: string, key: string, res: Response): Promise<never> {
    // Read the provider's short error code (e.g. SignatureDoesNotMatch) but never echo credentials.
    const text = await res.text().catch(() => '');
    const code = /<Code>([^<]{1,80})<\/Code>/.exec(text)?.[1];
    throw new Error(`${this.label} ${op} ${key} failed: HTTP ${res.status}${code ? ` ${code}` : ''}`);
  }
  async put(key: string, body: Buffer | string, mediaType: string) {
    const buf = typeof body === 'string' ? Buffer.from(body) : body;
    const res = await this.send('PUT', key, buf, mediaType);
    if (!res.ok) await this.fail('put', key, res);
    await res.arrayBuffer().catch(() => undefined);
    return { key, size: buf.length, sha256: sha256(buf) };
  }
  async get(key: string) {
    const res = await this.send('GET', key);
    if (!res.ok) await this.fail('get', key, res);
    return Buffer.from(await res.arrayBuffer());
  }
  async exists(key: string) {
    const res = await this.send('HEAD', key);
    if (res.ok) return true;
    if (res.status === 404) return false;
    return this.fail('head', key, res);
  }
  async remove(key: string) {
    const res = await this.send('DELETE', key);
    if (!res.ok && res.status !== 404) await this.fail('delete', key, res);
    await res.arrayBuffer().catch(() => undefined);
  }
  describe() {
    return `${this.label}:${this.cfg.endpoint}/${this.cfg.bucket}`;
  }
}

export function createStorage(cfg: Config['storage']): Storage {
  if (cfg.driver !== 'local') {
    if (!cfg.s3) throw new Error(`Storage driver ${cfg.driver} has no settings`);
    return new S3Storage(cfg.s3, fetch, cfg.driver);
  }
  return new LocalStorage(cfg.dir);
}
