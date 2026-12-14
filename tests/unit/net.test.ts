import { test } from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import { isBlockedAddress, normalizeUrl, validateUrl, safeFetch, RateLimiter } from '#core/security/net.ts';
import { strictPolicy, fixturePolicy } from '../helpers/fixtures.ts';

test('blocked addresses cover private, loopback, link-local, metadata and mapped IPv6', () => {
  for (const ip of ['127.0.0.1', '10.1.2.3', '172.16.0.1', '192.168.1.1', '169.254.169.254', '0.0.0.0', '100.64.0.1', '::1', 'fc00::1', 'fe80::1', '::ffff:127.0.0.1', 'fd00:ec2::254'])
    assert.equal(isBlockedAddress(ip), true, ip);
  for (const ip of ['93.184.216.34', '2606:4700::1111']) assert.equal(isBlockedAddress(ip), false, ip);
});

test('normalizeUrl removes tracking, fragments and default ports', () => {
  assert.equal(normalizeUrl('HTTPS://Example.com:443/a/?utm_source=x&b=2&a=1#top'), 'https://example.com/a?a=1&b=2');
});

test('validateUrl rejects bad schemes, credentials, private hosts and odd ports', () => {
  assert.throws(() => validateUrl('file:///etc/passwd', strictPolicy), { code: 'blocked_url' });
  assert.throws(() => validateUrl('http://user:pw@example.com/', strictPolicy));
  assert.throws(() => validateUrl('http://127.0.0.1/', strictPolicy), { code: 'blocked_url' });
  assert.throws(() => validateUrl('http://localhost/', strictPolicy), { code: 'blocked_url' });
  assert.throws(() => validateUrl('http://metadata.google.internal/', strictPolicy), { code: 'blocked_url' });
  assert.throws(() => validateUrl('http://example.com:22/', strictPolicy));
  assert.throws(() => validateUrl('not a url', strictPolicy), { code: 'invalid_url' });
  assert.ok(validateUrl('https://example.com/', strictPolicy));
});

test('safeFetch blocks a redirect into a private address and enforces size limits', async () => {
  const srv = http.createServer((req, res) => {
    if (req.url === '/redirect') { res.writeHead(302, { location: 'http://10.0.0.1/' }); res.end(); return; }
    if (req.url === '/big') { res.writeHead(200); res.end(Buffer.alloc(2_000_000)); return; }
    res.writeHead(200, { 'content-type': 'text/plain' }); res.end('ok');
  });
  await new Promise<void>((r) => srv.listen(0, '127.0.0.1', r));
  const base = `http://127.0.0.1:${(srv.address() as any).port}`;
  try {
    const ok = await safeFetch(base + '/', { ...fixturePolicy, allowPrivateHosts: ['127.0.0.1'] });
    assert.equal(ok.body.toString(), 'ok');
    await assert.rejects(safeFetch(base + '/redirect', fixturePolicy), { code: 'blocked_url' });
    await assert.rejects(safeFetch(base + '/big', { ...fixturePolicy, maxBytes: 1000 }), { code: 'too_large' });
    await assert.rejects(safeFetch(base + '/', strictPolicy), { code: 'blocked_url' });
  } finally { srv.close(); }
});

test('RateLimiter allows a burst then refills over time', () => {
  const rl = new RateLimiter(2, 1);
  assert.equal(rl.take('a', 0), true);
  assert.equal(rl.take('a', 0), true);
  assert.equal(rl.take('a', 0), false);
  assert.equal(rl.take('a', 1000), true);
  assert.equal(rl.take('b', 0), true);
});
