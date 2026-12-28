// Serves apps/web/public on 127.0.0.1 with the live site's page security header (DEMO_CSP) on every HTML page, so a
// sample's forms, scripts and links behave here exactly as they do on the live site.
// Use: node scripts/serve-public.ts [port]   (default 8790)
import { createServer } from 'node:http';
import { readFile, stat } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { DEMO_CSP } from '../packages/core/src/security/demoCsp.ts';

export const PUBLIC_DIR = fileURLToPath(new URL('../apps/web/public/', import.meta.url));
const TYPES: Record<string, string> = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json',
  '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.woff2': 'font/woff2', '.ics': 'text/calendar',
};

export function servePublic(port: number, dir = PUBLIC_DIR) {
  const root = path.resolve(dir);
  const server = createServer(async (req, res) => {
    try {
      let p = decodeURIComponent(new URL(req.url ?? '/', 'http://x').pathname);
      if (p.endsWith('/')) p += 'index.html';
      const file = path.resolve(root, '.' + p);
      if (!file.startsWith(root + path.sep) || !(await stat(file)).isFile()) throw new Error('not found');
      const ext = path.extname(file).toLowerCase();
      const headers: Record<string, string> = { 'content-type': TYPES[ext] ?? 'application/octet-stream' };
      // The same headers the live server sends (apps/api/src/server.ts): the page gets DEMO_CSP; every other file is
      // readable from the sandboxed page's opaque origin, so its fonts load as they do live.
      headers['cross-origin-resource-policy'] = 'cross-origin';
      if (ext === '.html') headers['content-security-policy'] = DEMO_CSP;
      else { headers['access-control-allow-origin'] = '*'; headers['content-security-policy'] = "default-src 'none'; frame-ancestors 'none'"; }
      res.writeHead(200, headers); res.end(await readFile(file));
    } catch { res.writeHead(404, { 'content-type': 'text/plain' }); res.end('not found'); }
  });
  return new Promise<typeof server>((resolve) => server.listen(port, '127.0.0.1', () => resolve(server)));
}

if (process.argv[1] && fileURLToPath(import.meta.url) === path.resolve(process.argv[1])) {
  const port = Number(process.argv[2] ?? 8790);
  await servePublic(port);
  console.log(`Serving apps/web/public with the live page security header at http://127.0.0.1:${port}/`);
}
