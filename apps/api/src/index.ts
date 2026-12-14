import { createRuntime } from '#core/bootstrap.ts';
import { migrate } from '#core/db/index.ts';
import { buildServer } from './server.ts';

/** Starts the REST API. Settings come from the environment (see .env.example). */
const rt = createRuntime();
await migrate(rt.db, (m) => console.log(m));
const app = await buildServer(rt, { logger: true });
const port = Number(process.env.DIL_API_PORT ?? process.env.PORT ?? 8080);
const host = process.env.DIL_API_HOST ?? '127.0.0.1';
await app.listen({ port, host });

let stopping = false;
async function shutdown(signal: string) {
  if (stopping) return;
  stopping = true;
  app.log.info(`${signal}: closing`);
  await app.close();
  await rt.close();
  process.exit(0);
}
process.on('SIGTERM', () => void shutdown('SIGTERM'));
process.on('SIGINT', () => void shutdown('SIGINT'));
