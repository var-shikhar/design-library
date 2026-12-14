import http from 'node:http';
import type { AddressInfo } from 'node:net';

/** A fake language-model endpoint on 127.0.0.1. Tests set `respond` and read `requests`. */
export interface FakeAi {
  url: string;
  requests: { path: string; headers: http.IncomingHttpHeaders; body: any }[];
  respond: (req: { path: string; body: any }) => { status: number; body: unknown; headers?: Record<string, string> };
  close(): Promise<void>;
}

export async function startFakeAi(): Promise<FakeAi> {
  const fake: FakeAi = {
    url: '',
    requests: [],
    respond: () => ({ status: 500, body: { error: 'no responder set' } }),
    close: async () => {},
  };
  const server = http.createServer((req, res) => {
    let raw = '';
    req.on('data', (c) => { raw += c; });
    req.on('end', () => {
      let body: any = null;
      try { body = JSON.parse(raw); } catch { body = raw; }
      fake.requests.push({ path: req.url ?? '', headers: req.headers, body });
      const r = fake.respond({ path: req.url ?? '', body });
      res.writeHead(r.status, { 'content-type': 'application/json', ...(r.headers ?? {}) });
      res.end(typeof r.body === 'string' ? r.body : JSON.stringify(r.body));
    });
  });
  await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve));
  fake.url = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
  fake.close = () => new Promise<void>((resolve) => server.close(() => resolve()));
  return fake;
}

/** A review a model might write, with one label outside the vocabulary to check that it is dropped. */
export function sampleModelReview(world = 'editorial-luxury') {
  return {
    summary: 'A restrained editorial site with generous whitespace and a serif-led hierarchy.',
    identity: 'Quiet, gallery-like presentation of architectural work.',
    design_world: 'Editorial luxury', typography: 'Serif display over a neutral sans body.', colour: 'Warm neutrals with one dark accent.',
    spacing: 'Large vertical rhythm.', density: 'Airy.', composition: 'Asymmetric two-column blocks.', grid: 'Twelve-column feel.',
    imagery: 'Large full-bleed photographs.', surfaces: 'Flat, few borders.', navigation: 'Minimal top bar.', responsive: 'Stacks on mobile.',
    motion: 'Not assessed from static capture.',
    principles: ['Let the photography carry the page'], strengths: ['Clear typographic hierarchy'], weaknesses: ['Low-contrast captions'],
    suitable_uses: ['Architecture portfolios'], unsuitable_uses: ['Dense dashboards'], do_not_copy: ['The studio photography'],
    improvements: ['Raise caption contrast'],
    worlds: [{ slug: world, confidence: 0.8, evidence: ['serif display', 'muted palette'] }, { slug: 'made-up-world', confidence: 0.9, evidence: ['none'] }],
    industries: [{ slug: 'architecture-interior', confidence: 0.85, evidence: ['project pages'] }],
    disciplines: [{ slug: 'editorial-design', confidence: 0.7, evidence: ['long-form layout'] }],
    tags: ['Editorial', 'serif headings'],
  };
}
