import request from 'supertest';
import { afterEach, describe, expect, it, vi } from 'vitest';

const fakeDb = { query: vi.fn().mockResolvedValue([]), close: vi.fn() };

vi.mock('./db/database.js', () => ({ createDatabase: vi.fn(() => fakeDb) }));
vi.mock('./db/migrate.js', () => ({ migrate: vi.fn().mockResolvedValue(undefined) }));

const { startServer } = await import('./server.js');
const { migrate } = await import('./db/migrate.js');

const env = {
  PORT: '0',
  DATABASE_URL: 'postgresql://user:pass@host/db',
  JWT_SECRET: 'x'.repeat(40),
  GEMINI_API_KEY: 'key',
};

describe('startServer', () => {
  let server;

  afterEach(async () => {
    process.removeAllListeners('SIGTERM');
    if (server?.listening) await new Promise((resolve) => server.close(resolve));
  });

  it('migrates the database, then serves the API', async () => {
    vi.spyOn(console, 'info').mockImplementation(() => {});
    server = await startServer(env);

    expect(migrate).toHaveBeenCalledWith(fakeDb);
    const response = await request(server).get('/api/health');
    expect(response.body).toEqual({ status: 'ok' });
  });

  it('closes the server and database on SIGTERM', async () => {
    vi.spyOn(console, 'info').mockImplementation(() => {});
    server = await startServer(env);
    if (!server.listening) await new Promise((resolve) => server.once('listening', resolve));

    process.emit('SIGTERM');
    await new Promise((resolve) => server.once('close', resolve));
    expect(fakeDb.close).toHaveBeenCalled();
  });

  it('refuses to start with invalid configuration', async () => {
    await expect(startServer({})).rejects.toThrow(/Invalid environment configuration/);
  });
});
