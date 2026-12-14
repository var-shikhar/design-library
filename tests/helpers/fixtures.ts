// Serves the fictional fixture sites from knowledge/fixtures/sites on 127.0.0.1 only.
import http from 'node:http';
import { readFile, stat } from 'node:fs/promises';
import path from 'node:path';
import type { NetPolicy } from '#core/security/net.ts';

const ROOT = path.resolve(import.meta.dirname, '../../knowledge/fixtures/sites');
const TYPES: Record<string, string> = { '.html': 'text/html; charset=utf-8', '.css': 'text/css', '.svg': 'image/svg+xml', '.png': 'image/png', '.xml': 'application/xml', '.txt': 'text/plain' };

export interface FixtureServer { url: string; port: number; close(): Promise<void> }

/** Serves all fixture sites under /<site>/, or one site at the root when `site` is given (so its root-relative links work). */
export async function startFixtureServer(site?: string): Promise<FixtureServer> {
  const root = site ? path.resolve(ROOT, site) : ROOT;
  let origin = '';
  const srv = http.createServer(async (req, res) => {
    let p = decodeURIComponent((req.url ?? '/').split('?')[0]);
    if (p.endsWith('/')) p += 'index.html';
    let file = path.resolve(root, '.' + p);
    if (!file.startsWith(root + path.sep)) { res.writeHead(403); res.end(); return; }
    try {
      if ((await stat(file)).isDirectory()) file = path.join(file, 'index.html');
    } catch { /* falls through to 404 below */ }
    try {
      let body: Buffer | string = await readFile(file);
      if (file.endsWith('.xml')) body = body.toString('utf8').replaceAll('{{origin}}', origin);
      res.writeHead(200, { 'content-type': TYPES[path.extname(file)] ?? 'application/octet-stream' });
      res.end(body);
    } catch {
      res.writeHead(404, { 'content-type': 'text/plain' });
      res.end('not found');
    }
  });
  await new Promise<void>((r) => srv.listen(0, '127.0.0.1', r));
  const port = (srv.address() as any).port as number;
  origin = `http://127.0.0.1:${port}`;
  return { url: `http://127.0.0.1:${port}`, port, close: () => new Promise((r) => srv.close(() => r())) };
}

export const fixturePolicy: NetPolicy = { allowPrivateHosts: ['127.0.0.1'], timeoutMs: 10000, maxBytes: 5_000_000, maxRedirects: 3 };
export const strictPolicy: NetPolicy = { allowPrivateHosts: [], timeoutMs: 5000, maxBytes: 1_000_000, maxRedirects: 3 };
export const VIEWPORTS = [
  { name: 'desktop', width: 1440, height: 900 },
  { name: 'tablet', width: 834, height: 1112 },
  { name: 'mobile', width: 390, height: 844 },
];

export function findNode(n: any, pred: (n: any) => boolean): any {
  if (pred(n)) return n;
  for (const c of n.children ?? []) { const f = findNode(c, pred); if (f) return f; }
  return undefined;
}
