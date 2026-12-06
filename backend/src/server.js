import { pathToFileURL } from 'node:url';
import { createApp } from './app.js';
import { loadConfig } from './config/env.js';
import { buildServices } from './container.js';
import { createDatabase } from './db/database.js';
import { migrate } from './db/migrate.js';

/**
 * Starts the API: validates config, prepares the database, then listens.
 * Closes cleanly on SIGTERM, which Render sends before replacing an instance.
 *
 * @param {Record<string, string | undefined>} [env]
 * @returns {Promise<import('node:http').Server>}
 */
export async function startServer(env = process.env) {
  const config = loadConfig(env);
  const db = createDatabase(config.databaseUrl);
  await migrate(db);

  const app = createApp({ config, services: buildServices({ config, db }) });
  const server = app.listen(config.port, () => {
    console.info(`AI Scam Shield API listening on port ${config.port}`);
  });

  process.once('SIGTERM', () => {
    server.close(() => db.close());
  });
  return server;
}

const isEntryPoint = process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href;
if (isEntryPoint) {
  startServer().catch((error) => {
    console.error(`Failed to start server: ${error.message}`);
    process.exit(1);
  });
}
