import { resolve } from 'node:path';

/** Runtime configuration, read once from the environment. No secrets reach the browser. */
export interface Config {
  databaseUrl: string;
  storage: { driver: 'local' | 's3'; dir: string; s3?: { endpoint: string; bucket: string; region: string; accessKeyId: string; secretAccessKey: string } };
  publicRead: boolean;
  /** Base address that media links are built on, e.g. https://adl.example.com. Media is never inlined. */
  publicBaseUrl: string;
  bootstrapAdminKey?: string;
  capture: { engine: 'auto' | 'static' | 'browser'; chromiumPath?: string; timeoutMs: number; maxBytes: number; maxPages: number; maxRedirects: number; politenessMs: number; respectRobots: boolean };
  worker: { concurrency: number; pollMs: number; staleMs: number };
  security: { allowPrivateHosts: string[] };
  ai: { provider: string; model?: string; endpoint?: string; apiKey?: string; timeoutMs: number; maxRetries: number; temperature?: number; vision: boolean; maxTokens: number; effort?: string; maxImages: number };
}

function list(v: string | undefined): string[] {
  return (v ?? '').split(',').map((s) => s.trim()).filter(Boolean);
}

export function loadConfig(env: NodeJS.ProcessEnv = process.env): Config {
  const engine = (env.DIL_CAPTURE_ENGINE ?? 'auto') as Config['capture']['engine'];
  return {
    databaseUrl: env.DATABASE_URL ?? 'postgres://dil:dil@127.0.0.1:5432/dil',
    storage: env.DIL_STORAGE_DRIVER === 's3'
      ? {
          driver: 's3', dir: resolve(env.DIL_STORAGE_DIR ?? 'data/storage'),
          s3: {
            endpoint: env.S3_ENDPOINT ?? '', bucket: env.S3_BUCKET ?? '', region: env.S3_REGION ?? 'us-east-1',
            accessKeyId: env.S3_ACCESS_KEY_ID ?? '', secretAccessKey: env.S3_SECRET_ACCESS_KEY ?? '',
          },
        }
      : { driver: 'local', dir: resolve(env.DIL_STORAGE_DIR ?? 'data/storage') },
    publicRead: (env.DIL_PUBLIC_READ ?? 'true') === 'true',
    publicBaseUrl: (env.DIL_PUBLIC_URL ?? 'http://localhost:8080').replace(/\/+$/, ''),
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
  };
}
