import { test, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import { fetchWithWake, isWakeAnswer, isHostPage, onWakingChange, resetWakeState, type FetchLike } from '../../apps/web/src/wake.ts';

const json = (status: number, body: unknown) => new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json' } });
const html = (status: number) => new Response('<html>Service waking up</html>', { status, headers: { 'content-type': 'text/html' } });

/** A fake fetch that answers from a script, and a clock that sleeps instantly. */
function scripted(answers: Array<Response | Error>) {
  const calls: Array<{ url: string; method: string }> = [];
  let t = 0;
  const fetch: FetchLike = async (url, init) => {
    calls.push({ url, method: (init?.method ?? 'GET').toUpperCase() });
    const a = answers.shift();
    if (!a) throw new Error('no more answers');
    if (a instanceof Error) throw a;
    return a;
  };
  return { calls, opts: { fetch, sleep: async (ms: number) => { t += ms; }, now: () => t } };
}

beforeEach(() => resetWakeState());

test('tells the host page and proxy errors apart from the API', async () => {
  assert.equal(await isWakeAnswer(html(200)), true);
  assert.equal(await isWakeAnswer(new Response('', { status: 502 })), true);
  assert.equal(await isWakeAnswer(new Response('', { status: 504 })), true);
  assert.equal(await isWakeAnswer(html(503)), true);
  assert.equal(await isWakeAnswer(json(503, { error: { code: 'unavailable' } })), true);
  assert.equal(await isWakeAnswer(json(503, { error: { code: 'other' } })), false);
  assert.equal(await isWakeAnswer(json(200, { ok: true })), false);
  assert.equal(await isWakeAnswer(json(404, { error: { code: 'not_found' } })), false);
  assert.equal(isHostPage(new Response('', { status: 504 })), false);
  assert.equal(isHostPage(html(200)), true);
});

test('a read waits through a sleeping server and the banner turns on and off', async () => {
  const s = scripted([new TypeError('network'), html(200), new Response('', { status: 502 }), json(200, { items: [] })]);
  const seen: boolean[] = [];
  const off = onWakingChange((w) => seen.push(w));
  try {
    const res = await fetchWithWake('/api/v1/search', {}, s.opts);
    assert.equal(res.status, 200);
    assert.equal(s.calls.length, 4);
    assert.deepEqual(seen, [true, false]);
  } finally { off(); }
});

test('a read gives up after the limit and returns the last answer', async () => {
  const s = scripted(Array.from({ length: 100 }, () => new Response('', { status: 504 })));
  const res = await fetchWithWake('/api/v1/search', {}, { ...s.opts, maxWaitMs: 20_000 });
  assert.equal(res.status, 504);
  assert.ok(s.calls.length > 3 && s.calls.length < 20);
});

test('a change first waits for health, then is sent once', async () => {
  const s = scripted([html(200), json(200, { ok: true }), json(201, { id: 'x' })]);
  const res = await fetchWithWake('/api/v1/imports', { method: 'POST' }, s.opts);
  assert.equal(res.status, 201);
  assert.deepEqual(s.calls.map((c) => `${c.method} ${c.url}`), ['GET /api/v1/health', 'GET /api/v1/health', 'POST /api/v1/imports']);
});

test('a change is not repeated when it may have reached the API', async () => {
  const s = scripted([json(200, { ok: true }), new Response('', { status: 504 })]);
  const res = await fetchWithWake('/api/v1/imports', { method: 'POST' }, s.opts);
  assert.equal(res.status, 504);
  assert.equal(s.calls.filter((c) => c.method === 'POST').length, 1);

  resetWakeState();
  const s2 = scripted([json(200, { ok: true }), new TypeError('network')]);
  await assert.rejects(fetchWithWake('/api/v1/imports', { method: 'POST' }, s2.opts), TypeError);
  assert.equal(s2.calls.filter((c) => c.method === 'POST').length, 1);
});

test('a change is repeated when the host page shows it never reached the API', async () => {
  const s = scripted([json(200, { ok: true }), html(200), json(201, { id: 'x' })]);
  const res = await fetchWithWake('/api/v1/imports', { method: 'POST' }, s.opts);
  assert.equal(res.status, 201);
  assert.equal(s.calls.filter((c) => c.method === 'POST').length, 2);
});

test('a change skips the health check when the server answered recently', async () => {
  const s = scripted([json(200, { items: [] }), json(201, { id: 'x' })]);
  await fetchWithWake('/api/v1/search', {}, s.opts);
  await fetchWithWake('/api/v1/imports', { method: 'POST' }, s.opts);
  assert.deepEqual(s.calls.map((c) => c.url), ['/api/v1/search', '/api/v1/imports']);
});
