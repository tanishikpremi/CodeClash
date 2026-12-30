import pg from 'pg';
import { env } from './env.js';

const { Pool } = pg;

let pool = null;

export function getSqlChallengePool() {
  if (!env.sqlChallengeDatabaseUrl) {
    return null;
  }

  if (!pool) {
    pool = new Pool({
      connectionString: env.sqlChallengeDatabaseUrl,
      max: 5,
      idleTimeoutMillis: 10000,
      connectionTimeoutMillis: 2000,
    });
  }

  return pool;
}

export async function closeSqlChallengePool() {
  if (pool) {
    await pool.end().catch(() => {});
    pool = null;
  }
}
