import { test } from 'node:test';
import assert from 'node:assert/strict';
import { storageFromEnv } from '#core/config.ts';
import { S3Storage, createStorage } from '#core/storage/index.ts';

const AK = 'AKIDEXAMPLE';
const SK = 'wJalrXUtnFEMI/K7MDENG+bPxRfiCYEXAMPLEKEY';

test('storage defaults to the local folder and rejects unknown drivers', () => {
  assert.equal(storageFromEnv({}).driver, 'local');
  assert.throws(() => storageFromEnv({ DIL_STORAGE_DRIVER: 'dropbox' }), /must be one of local, r2, b2, supabase, s3/);
});

test('free provider presets build the documented endpoints', () => {
  const r2 = storageFromEnv({ DIL_STORAGE_DRIVER: 'r2', R2_ACCOUNT_ID: 'ABCDEF0123', R2_BUCKET: 'adl', R2_ACCESS_KEY_ID: 'k', R2_SECRET_ACCESS_KEY: 's' });
  assert.deepEqual(r2.s3, { endpoint: 'https://abcdef0123.r2.cloudflarestorage.com', bucket: 'adl', region: 'auto', accessKeyId: 'k', secretAccessKey: 's' });

  const b2 = storageFromEnv({ DIL_STORAGE_DRIVER: 'b2', B2_REGION: 'us-east-005', B2_BUCKET: 'adl', B2_KEY_ID: 'k', B2_APPLICATION_KEY: 's' });
  assert.equal(b2.s3?.endpoint, 'https://s3.us-east-005.backblazeb2.com');
  assert.equal(b2.s3?.region, 'us-east-005');

  const sb = storageFromEnv({
    DIL_STORAGE_DRIVER: 'supabase', SUPABASE_PROJECT_REF: 'abcdefghijklmnopqrst', SUPABASE_REGION: 'ap-south-1',
    SUPABASE_BUCKET: 'adl', SUPABASE_S3_ACCESS_KEY_ID: 'k', SUPABASE_S3_SECRET_ACCESS_KEY: 's',
  });
  assert.equal(sb.s3?.endpoint, 'https://abcdefghijklmnopqrst.storage.supabase.co/storage/v1/s3');
  const sbLocal = storageFromEnv({
    DIL_STORAGE_DRIVER: 'supabase', SUPABASE_S3_ENDPOINT: 'http://127.0.0.1:54321/storage/v1/s3/', SUPABASE_REGION: 'local',
    SUPABASE_BUCKET: 'adl', SUPABASE_S3_ACCESS_KEY_ID: 'k', SUPABASE_S3_SECRET_ACCESS_KEY: 's',
  });
  assert.equal(sbLocal.s3?.endpoint, 'http://127.0.0.1:54321/storage/v1/s3');
});

test('a provider with missing or unsafe settings fails at start and names them', () => {
  assert.throws(() => storageFromEnv({ DIL_STORAGE_DRIVER: 'r2', R2_BUCKET: 'adl' }), /R2_ACCOUNT_ID, R2_ACCESS_KEY_ID, R2_SECRET_ACCESS_KEY/);
  assert.throws(() => storageFromEnv({ DIL_STORAGE_DRIVER: 'b2', B2_REGION: 'evil.com/x', B2_BUCKET: 'a', B2_KEY_ID: 'k', B2_APPLICATION_KEY: 's' }), /B2_REGION/);
  assert.throws(() => storageFromEnv({ DIL_STORAGE_DRIVER: 's3', S3_ENDPOINT: 'ftp://x', S3_BUCKET: 'a', S3_ACCESS_KEY_ID: 'k', S3_SECRET_ACCESS_KEY: 's' }), /http or https/);
  assert.throws(() => new S3Storage({ endpoint: 'https://x.example', bucket: '../etc', region: 'auto', accessKeyId: AK, secretAccessKey: SK }), /bucket name/);
});

// Reference signatures computed independently with botocore 1.45's S3SigV4Auth (signed payload)
// at 2026-12-15T10:30:45Z, including keys that need RFC 3986 escaping.
const vectors = [
  { region: 'auto', endpoint: 'https://0123456789abcdef0123456789abcdef.r2.cloudflarestorage.com', method: 'PUT', key: 'refs/REF-0001/desktop.png', body: 'hello world', type: 'text/plain', sig: '40a964a7e8084701321be452f9aaf6c269d5874560840d2279050d65c6af3a7b' },
  { region: 'auto', endpoint: 'https://0123456789abcdef0123456789abcdef.r2.cloudflarestorage.com', method: 'GET', key: 'components/CMP-0002/implementation/Hero (v2)!.tsx', sig: '50a7d1519cbcad7736c73a1c24d5e57e67d4b4d4ee0a4807c16e1a87372a8a23' },
  { region: 'auto', endpoint: 'https://0123456789abcdef0123456789abcdef.r2.cloudflarestorage.com', method: 'GET', key: 'a b/ünïcode*.txt', sig: '1aaa5d74a0f12ec59dbb217b6f5fdf90e65f93e0b22832c0e0a0150a27c5c9d9' },
  { region: 'us-east-005', endpoint: 'https://s3.us-east-005.backblazeb2.com', method: 'GET', key: 'refs/REF-0001/desktop.png', sig: '6a17f2a0462b090a587554fe2483abf22e8b7c743bf7742c22f7c37198583895' },
  { region: 'us-east-005', endpoint: 'https://s3.us-east-005.backblazeb2.com', method: 'HEAD', key: 'components/CMP-0002/implementation/Hero (v2)!.tsx', sig: '472b6dff917ba27d626edc68a01bb173f625a23507e95e254cad21d4defd9a7c' },
  { region: 'us-east-005', endpoint: 'https://s3.us-east-005.backblazeb2.com', method: 'HEAD', key: 'a b/ünïcode*.txt', sig: 'b7c7035730647955dfbe907c01a5e8c704daf1deb8c49d4647a61ff005756036' },
  { region: 'ap-south-1', endpoint: 'https://abcdefghijklmnopqrst.storage.supabase.co/storage/v1/s3', method: 'PUT', key: 'refs/REF-0001/desktop.png', body: 'hello world', type: 'text/plain', sig: 'd7290dcf5fbf4075d8197fd7e4ccc627258d2ee0c71e4ab854e8b8fc4705355b' },
  { region: 'ap-south-1', endpoint: 'https://abcdefghijklmnopqrst.storage.supabase.co/storage/v1/s3', method: 'GET', key: 'components/CMP-0002/implementation/Hero (v2)!.tsx', sig: '840d4f9fc7863042859e24660d8a7caba11b58c669bbeda5109c072aa49710fb' },
  { region: 'ap-south-1', endpoint: 'https://abcdefghijklmnopqrst.storage.supabase.co/storage/v1/s3', method: 'HEAD', key: 'a b/ünïcode*.txt', sig: '781b11086e18cec1047655ee0d99adca0ef815d6e34914652733feea2b0f238e' },
];

test('request signatures match an independent SigV4 reference for R2, B2 and Supabase', () => {
  const now = new Date(Date.UTC(2026, 11, 15, 10, 30, 45));
  for (const v of vectors) {
    const s = new S3Storage({ endpoint: v.endpoint, bucket: 'adl-media', region: v.region, accessKeyId: AK, secretAccessKey: SK });
    const h = s.sign(v.method, s.url(v.key), Buffer.from(v.body ?? ''), v.type, now);
    assert.equal(h.authorization.split('Signature=')[1], v.sig, `${v.method} ${v.key} on ${v.endpoint}`);
    assert.match(h.authorization, new RegExp(`Credential=${AK}/20261215/${v.region}/s3/aws4_request`));
  }
});

function fakeFetch(handler: (method: string, url: string) => Response) {
  const calls: { method: string; url: string; signal?: AbortSignal | null }[] = [];
  const f = (async (url: string, init: RequestInit) => {
    calls.push({ method: init.method ?? 'GET', url, signal: init.signal });
    return handler(init.method ?? 'GET', url);
  }) as unknown as typeof fetch;
  return { f, calls };
}

test('provider errors are clear: 404 means absent, other failures throw with the S3 error code', async () => {
  const cfg = { endpoint: 'https://s3.us-east-005.backblazeb2.com', bucket: 'adl', region: 'us-east-005', accessKeyId: AK, secretAccessKey: SK };
  const notFound = fakeFetch(() => new Response(null, { status: 404 }));
  const s = new S3Storage(cfg, notFound.f, 'b2');
  assert.equal(await s.exists('a/b.png'), false);
  await s.remove('a/b.png'); // deleting a missing object is fine
  assert.ok(notFound.calls.every((c) => c.signal), 'every request carries a timeout');

  const denied = fakeFetch(() => new Response('<Error><Code>SignatureDoesNotMatch</Code></Error>', { status: 403 }));
  const d = new S3Storage(cfg, denied.f, 'b2');
  await assert.rejects(() => d.put('a/b.png', 'x', 'image/png'), /b2 put a\/b.png failed: HTTP 403 SignatureDoesNotMatch/);
  await assert.rejects(() => d.exists('a/b.png'), /HTTP 403/);
  await assert.rejects(() => d.get('a/b.png'), (e: Error) => !e.message.includes(SK));
});

test('createStorage picks the S3-protocol client for every hosted driver', () => {
  const s = createStorage(storageFromEnv({ DIL_STORAGE_DRIVER: 'r2', R2_ACCOUNT_ID: 'abc', R2_BUCKET: 'adl', R2_ACCESS_KEY_ID: 'k', R2_SECRET_ACCESS_KEY: 's' }));
  assert.equal(s.describe(), 'r2:https://abc.r2.cloudflarestorage.com/adl');
  assert.match(createStorage(storageFromEnv({})).describe(), /^local:/);
});
