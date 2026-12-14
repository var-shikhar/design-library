import { createDb, migrate, type Db } from '#core/db/index.ts';

export const TEST_DB_URL = process.env.DIL_TEST_DATABASE_URL ?? 'postgres://dil:dil@127.0.0.1:5432/dil_test';

/** A clean, migrated test database. Only ever points at the dil_test database. */
export async function freshDb(): Promise<Db> {
  if (!/\/dil_test(\?|$)/.test(TEST_DB_URL)) throw new Error('Refusing to reset a database that is not dil_test');
  const db = createDb(TEST_DB_URL);
  await db.query('DROP SCHEMA public CASCADE; CREATE SCHEMA public;');
  await migrate(db, () => {});
  return db;
}
