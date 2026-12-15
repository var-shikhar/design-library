import { createRuntime, runMigrations } from '#core/bootstrap.ts';
import { Worker } from '#core/worker.ts';

/** The background worker: runs imports (and, in later milestones, analysis and reconstruction). */
const rt = createRuntime();
await runMigrations(rt, (m) => console.log(m));
const worker = new Worker(rt.ctx());
await worker.start();

let stopping = false;
async function shutdown(signal: string) {
  if (stopping) return;
  stopping = true;
  console.log(`[worker] ${signal}: finishing running jobs`);
  await worker.stop();
  await rt.close();
  process.exit(0);
}
process.on('SIGTERM', () => void shutdown('SIGTERM'));
process.on('SIGINT', () => void shutdown('SIGINT'));
