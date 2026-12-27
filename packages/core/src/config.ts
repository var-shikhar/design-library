import { resolve } from 'node:path';

/** Runtime configuration, read once from the environment. No secrets reach the browser. */
export interface Config {
  databaseUrl: string;
  /** Optional direct (non-pooled) URL used only for migrations, e.g. Neon's host without `-pooler`. */
  databaseDirectUrl?: string;
  storage: { driver: StorageDriver; dir: string; s3?: S3Settings };
  publicRead: boolean;
  /** Base address that media links are built on, e.g. https://adl.example.com. Media is never inlined. */
  publicBaseUrl: string;
  bootstrapAdminKey?: string;
  capture: { engine: 'auto' | 'static' | 'browser'; chromiumPath?: string; timeoutMs: number; maxBytes: number; maxPages: number; maxRedirects: number; politenessMs: number; respectRobots: boolean };
  worker: { concurrency: number; pollMs: number; staleMs: number };
  security: { allowPrivateHosts: string[] };
  ai: { provider: string; model?: string; endpoint?: string; apiKey?: string; timeoutMs: number; maxRetries: number; temperature?: number; vision: boolean; maxTokens: number; effort?: string; maxImages: number };
  /** open: anyone may sign up; invite: only with an invite link; closed: admins add people. */
  signup: 'open' | 'invite' | 'closed';
  mail: MailSettings;
}

/**
 * How the service sends email (sign-up checks, password resets, invites). Render's free plan blocks
 * SMTP ports, so only an HTTP API is offered. `console` writes mail to the log and is for local use;
 * `memory` keeps mail in a list, for tests.
 */
export interface MailSettings { driver: 'console' | 'resend' | 'memory'; from: string; resendApiKey?: string }

export function mailFromEnv(env: NodeJS.ProcessEnv = process.env): MailSettings {
  const driver = (env.DIL_MAIL_DRIVER ?? 'console').trim().toLowerCase();
  if (!['console', 'resend', 'memory'].includes(driver)) throw new Error(`DIL_MAIL_DRIVER must be console, resend or memory (got "${driver}")`);
  const from = env.DIL_MAIL_FROM?.trim() || 'Design Library <onboarding@resend.dev>';
  if (driver === 'resend' && !env.RESEND_API_KEY?.trim()) throw new Error('DIL_MAIL_DRIVER=resend needs RESEND_API_KEY');
  return { driver: driver as MailSettings['driver'], from, resendApiKey: env.RESEND_API_KEY?.trim() || undefined };
}

/**
 * Where screenshots, crops and files are kept. `local` is the default and needs nothing.
 * The free hosted options all speak the S3 protocol, so one signer serves them:
 *   r2       Cloudflare R2 (10 GB free, no egress fees)
 *   b2       Backblaze B2 (first 10 GB free)
 *   supabase Supabase Storage (1 GB on the Free plan)
 *   s3       any other S3-compatible endpoint, e.g. a self-hosted Garage or SeaweedFS
 */
export const STORAGE_DRIVERS = ['local', 'r2', 'b2', 'supabase', 's3'] as const;
export type StorageDriver = (typeof STORAGE_DRIVERS)[number];
export interface S3Settings { endpoint: string; bucket: string; region: string; accessKeyId: string; secretAccessKey: string }

const SLUG = /^[a-z0-9][a-z0-9-]*$/;

function need(env: NodeJS.ProcessEnv, driver: string, names: string[]): Record<string, string> {
  const missing = names.filter((n) => !env[n]?.trim());
  if (missing.length) throw new Error(`DIL_STORAGE_DRIVER=${driver} needs ${missing.join(', ')}`);
  return Object.fromEntries(names.map((n) => [n, env[n]!.trim()]));
}

function slug(value: string, name: string): string {
  if (!SLUG.test(value)) throw new Error(`${name} may only hold lower-case letters, digits and dashes`);
  return value;
}

function endpointUrl(value: string, name: string): string {
  let u: URL;
  try { u = new URL(value); } catch { throw new Error(`${name} is not a valid URL`); }
  if (u.protocol !== 'https:' && u.protocol !== 'http:') throw new Error(`${name} must be an http or https URL`);
  if (u.search || u.hash || u.username || u.password) throw new Error(`${name} must not hold a query, fragment or credentials`);
  return u.toString().replace(/\/+$/, '');
}

/** Reads the storage settings. Throws with the missing setting names, so a bad deploy fails at start. */
export function storageFromEnv(env: NodeJS.ProcessEnv = process.env): Config['storage'] {
  const dir = resolve(env.DIL_STORAGE_DIR ?? 'data/storage');
  const driver = (env.DIL_STORAGE_DRIVER ?? 'local').trim().toLowerCase();
  if (!(STORAGE_DRIVERS as readonly string[]).includes(driver)) {
    throw new Error(`DIL_STORAGE_DRIVER must be one of ${STORAGE_DRIVERS.join(', ')} (got "${driver}")`);
  }
  switch (driver as StorageDriver) {
    case 'local':
      return { driver: 'local', dir };
    case 'r2': {
      const v = need(env, driver, ['R2_ACCOUNT_ID', 'R2_BUCKET', 'R2_ACCESS_KEY_ID', 'R2_SECRET_ACCESS_KEY']);
      return {
        driver: 'r2', dir,
        s3: {
          endpoint: `https://${slug(v.R2_ACCOUNT_ID.toLowerCase(), 'R2_ACCOUNT_ID')}.r2.cloudflarestorage.com`,
          bucket: v.R2_BUCKET, region: 'auto', accessKeyId: v.R2_ACCESS_KEY_ID, secretAccessKey: v.R2_SECRET_ACCESS_KEY,
        },
      };
    }
    case 'b2': {
      const v = need(env, driver, ['B2_REGION', 'B2_BUCKET', 'B2_KEY_ID', 'B2_APPLICATION_KEY']);
      const region = slug(v.B2_REGION, 'B2_REGION');
      return {
        driver: 'b2', dir,
        s3: { endpoint: `https://s3.${region}.backblazeb2.com`, bucket: v.B2_BUCKET, region, accessKeyId: v.B2_KEY_ID, secretAccessKey: v.B2_APPLICATION_KEY },
      };
    }
    case 'supabase': {
      const v = need(env, driver, ['SUPABASE_REGION', 'SUPABASE_BUCKET', 'SUPABASE_S3_ACCESS_KEY_ID', 'SUPABASE_S3_SECRET_ACCESS_KEY']);
      const endpoint = env.SUPABASE_S3_ENDPOINT?.trim()
        ? endpointUrl(env.SUPABASE_S3_ENDPOINT.trim(), 'SUPABASE_S3_ENDPOINT')
        : `https://${slug(need(env, driver, ['SUPABASE_PROJECT_REF']).SUPABASE_PROJECT_REF, 'SUPABASE_PROJECT_REF')}.storage.supabase.co/storage/v1/s3`;
      return {
        driver: 'supabase', dir,
        s3: { endpoint, bucket: v.SUPABASE_BUCKET, region: v.SUPABASE_REGION, accessKeyId: v.SUPABASE_S3_ACCESS_KEY_ID, secretAccessKey: v.SUPABASE_S3_SECRET_ACCESS_KEY },
      };
    }
    case 's3': {
      const v = need(env, driver, ['S3_ENDPOINT', 'S3_BUCKET', 'S3_ACCESS_KEY_ID', 'S3_SECRET_ACCESS_KEY']);
      return {
        driver: 's3', dir,
        s3: {
          endpoint: endpointUrl(v.S3_ENDPOINT, 'S3_ENDPOINT'), bucket: v.S3_BUCKET, region: env.S3_REGION?.trim() || 'us-east-1',
          accessKeyId: v.S3_ACCESS_KEY_ID, secretAccessKey: v.S3_SECRET_ACCESS_KEY,
        },
      };
    }
  }
}

function list(v: string | undefined): string[] {
  return (v ?? '').split(',').map((s) => s.trim()).filter(Boolean);
}

export function loadConfig(env: NodeJS.ProcessEnv = process.env): Config {
  const engine = (env.DIL_CAPTURE_ENGINE ?? 'auto') as Config['capture']['engine'];
  return {
    databaseUrl: env.DATABASE_URL ?? 'postgres://dil:dil@127.0.0.1:5432/dil',
    databaseDirectUrl: env.DATABASE_DIRECT_URL?.trim() || undefined,
    storage: storageFromEnv(env),
    publicRead: (env.DIL_PUBLIC_READ ?? 'true') === 'true',
    // DIL_PUBLIC_URL is the one place for the site's address; Render's own RENDER_EXTERNAL_URL is only a fallback if it is unset.
    publicBaseUrl: (env.DIL_PUBLIC_URL ?? env.RENDER_EXTERNAL_URL ?? 'http://localhost:8080').replace(/\/+$/, ''),
    bootstrapAdminKey: env.DIL_BOOTSTRAP_ADMIN_KEY || undefined,
    capture: {
      engine,
      chromiumPath: env.DIL_CHROMIUM_PATH || undefined,
      timeoutMs: Number(env.DIL_CAPTURE_TIMEOUT_MS ?? 20000),
      maxBytes: Number(env.DIL_CAPTURE_MAX_BYTES ?? 5_000_000),
      maxPages: Number(env.DIL_CAPTURE_MAX_PAGES ?? 10),
      maxRedirects: Number(env.DIL_CAPTURE_MAX_REDIRECTS ?? 5),
      politenessMs: Number(env.DIL_CAPTURE_POLITENESS_MS ?? 1000),
      respectRobots: (env.DIL_CAPTURE_RESPECT_ROBOTS ?? 'true') === 'true',
    },
    worker: {
      concurrency: Number(env.DIL_WORKER_CONCURRENCY ?? 2),
      pollMs: Number(env.DIL_WORKER_POLL_MS ?? 5000),
      staleMs: Number(env.DIL_WORKER_STALE_MS ?? 15 * 60_000),
    },
    security: { allowPrivateHosts: list(env.DIL_ALLOW_PRIVATE_HOSTS) },
    ai: {
      provider: env.DIL_AI_PROVIDER ?? 'heuristic',
      model: env.DIL_AI_MODEL || undefined,
      endpoint: env.DIL_AI_ENDPOINT || undefined,
      apiKey: env.DIL_AI_API_KEY || undefined,
      timeoutMs: Number(env.DIL_AI_TIMEOUT_MS ?? 180000),
      maxRetries: Number(env.DIL_AI_MAX_RETRIES ?? 2),
      temperature: env.DIL_AI_TEMPERATURE ? Number(env.DIL_AI_TEMPERATURE) : undefined,
      vision: (env.DIL_AI_VISION ?? 'false') === 'true',
      maxTokens: Number(env.DIL_AI_MAX_TOKENS ?? 16000),
      effort: env.DIL_AI_EFFORT || undefined,
      maxImages: Number(env.DIL_AI_MAX_IMAGES ?? 2),
    },
    signup: signupMode(env.DIL_SIGNUP),
    mail: mailFromEnv(env),
  };
}

function signupMode(v: string | undefined): Config['signup'] {
  const m = (v ?? 'invite').trim().toLowerCase();
  if (m !== 'open' && m !== 'invite' && m !== 'closed') throw new Error(`DIL_SIGNUP must be open, invite or closed (got "${m}")`);
  return m;
}
