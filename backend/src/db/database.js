import pg from 'pg';

/**
 * Creates a connection pool for Neon Postgres. Neon closes idle connections,
 * so pool errors are logged instead of crashing the process.
 *
 * @param {string} connectionString
 * @param {{ Pool?: typeof pg.Pool, logger?: Pick<Console, 'error'> }} [options]
 * @returns {{ query: (text: string, params?: unknown[]) => Promise<object[]>, close: () => Promise<void> }}
 */
export function createDatabase(connectionString, { Pool = pg.Pool, logger = console } = {}) {
  const pool = new Pool({
    connectionString,
    max: 10,
    idleTimeoutMillis: 30_000,
    connectionTimeoutMillis: 10_000,
    ssl: { rejectUnauthorized: true },
  });

  pool.on('error', (error) => logger.error(`Database pool error: ${error.message}`));

  return {
    async query(text, params = []) {
      const result = await pool.query(text, params);
      return result.rows;
    },
    close: () => pool.end(),
  };
}
