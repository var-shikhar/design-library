/**
 * Checks the configured storage end to end: writes, reads, checks and deletes one small test object.
 * Usage: DIL_STORAGE_DRIVER=r2 R2_…=… node scripts/storage-check.ts
 * It prints the provider and bucket, never the keys.
 */
import { loadConfig } from '#core/config.ts';
import { createStorage } from '#core/storage/index.ts';
import { randomUUID } from 'node:crypto';

const storage = createStorage(loadConfig().storage);
const key = `healthcheck/${randomUUID()}.txt`;
const body = `adl storage check ${new Date().toISOString()} ünïcode`;
const step = (s: string) => process.stdout.write(`${s} … `);
try {
  console.log(`Storage: ${storage.describe()}`);
  step('write'); const put = await storage.put(key, body, 'text/plain; charset=utf-8'); console.log(`ok (${put.size} bytes)`);
  step('exists'); if (!(await storage.exists(key))) throw new Error('object not found after write'); console.log('ok');
  step('read'); if ((await storage.get(key)).toString() !== body) throw new Error('read back different bytes'); console.log('ok');
  step('delete'); await storage.remove(key); if (await storage.exists(key)) throw new Error('object still there after delete'); console.log('ok');
  console.log('Storage works.');
} catch (e) {
  console.log('FAILED');
  console.error((e as Error).message);
  process.exitCode = 1;
}
