import { mkdir, readFile, writeFile, stat, rm } from 'node:fs/promises';
import { dirname, join, resolve, sep } from 'node:path';
import { createHash, createHmac } from 'node:crypto';
import type { Config } from '../config.ts';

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

/**
 * Minimal S3-compatible client (AWS Signature V4, path-style URLs) so production can use
 * S3, MinIO or R2 without an SDK dependency.
 */
export class S3Storage implements Storage {
  cfg: NonNullable<Config['storage']['s3']>;
  fetchImpl: typeof fetch;
  constructor(cfg: NonNullable<Config['storage']['s3']>, fetchImpl: typeof fetch = fetch) {
    this.cfg = cfg;
    this.fetchImpl = fetchImpl;
  }
  url(key: string) {
    const base = this.cfg.endpoint.replace(/\/$/, '');
    const path = assertSafeKey(key).split('/').map(encodeURIComponent).join('/');
    return `${base}/${this.cfg.bucket}/${path}`;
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
  async put(key: string, body: Buffer | string, mediaType: string) {
    const buf = typeof body === 'string' ? Buffer.from(body) : body;
    const url = this.url(key);
    const res = await this.fetchImpl(url, { method: 'PUT', headers: this.sign('PUT', url, buf, mediaType), body: new Uint8Array(buf) });
    if (!res.ok) throw new Error(`S3 put ${key} failed: ${res.status}`);
    return { key, size: buf.length, sha256: sha256(buf) };
  }
  async get(key: string) {
    const url = this.url(key);
    const res = await this.fetchImpl(url, { headers: this.sign('GET', url, Buffer.alloc(0)) });
    if (!res.ok) throw new Error(`S3 get ${key} failed: ${res.status}`);
    return Buffer.from(await res.arrayBuffer());
  }
  async exists(key: string) {
    const url = this.url(key);
    const res = await this.fetchImpl(url, { method: 'HEAD', headers: this.sign('HEAD', url, Buffer.alloc(0)) });
    return res.ok;
  }
  async remove(key: string) {
    const url = this.url(key);
    await this.fetchImpl(url, { method: 'DELETE', headers: this.sign('DELETE', url, Buffer.alloc(0)) });
  }
  describe() {
    return `s3:${this.cfg.endpoint}/${this.cfg.bucket}`;
  }
}

export function createStorage(cfg: Config['storage']): Storage {
  if (cfg.driver === 's3' && cfg.s3) return new S3Storage(cfg.s3);
  return new LocalStorage(cfg.dir);
}
