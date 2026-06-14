import knex, { Knex } from 'knex';
import dotenv from 'dotenv';

dotenv.config();

const connection =
  process.env.DATABASE_URL ?? 'postgresql://ace:ace@localhost:5432/access_control';

const knexConfig: Knex.Config = {
  client: 'pg',
  connection,
  migrations: {
    directory: './migrations',
    extension: 'ts',
  },
};

let db: Knex | null = null;

export function getDb(): Knex {
  if (!db) {
    db = knex(knexConfig);
  }
  return db;
}

export async function closeDb(): Promise<void> {
  if (db) {
    await db.destroy();
    db = null;
  }
}
