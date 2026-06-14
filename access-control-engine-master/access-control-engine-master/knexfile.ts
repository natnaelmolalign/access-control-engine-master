import type { Knex } from 'knex';
import dotenv from 'dotenv';

dotenv.config();

const connection = process.env.DATABASE_URL ?? 'postgresql://ace:ace@localhost:5432/access_control';

const base: Knex.Config = {
  client: 'pg',
  connection,
  migrations: {
    directory: './migrations',
    extension: 'ts',
  },
};

const config: Record<string, Knex.Config> = {
  development: base,
  test: {
    ...base,
    connection: process.env.TEST_DATABASE_URL ?? connection,
  },
  production: base,
};

export default config;
