import { describe, expect, it, vi } from 'vitest';
import { silentLogger } from '../../test/fakes.js';
import { createDatabase } from './database.js';

function createFakePool() {
  const instances = [];
  class FakePool {
    constructor(options) {
      this.options = options;
      this.handlers = {};
      this.query = vi.fn().mockResolvedValue({ rows: [{ id: 1 }] });
      this.end = vi.fn().mockResolvedValue(undefined);
      instances.push(this);
    }

    on(event, handler) {
      this.handlers[event] = handler;
    }
  }
  return { FakePool, instances };
}

describe('createDatabase', () => {
  it('configures a TLS pool for the connection string', () => {
    const { FakePool, instances } = createFakePool();
    createDatabase('postgresql://neon/db', { Pool: FakePool, logger: silentLogger });
    expect(instances[0].options).toMatchObject({
      connectionString: 'postgresql://neon/db',
      ssl: { rejectUnauthorized: true },
    });
  });

  it('returns just the rows from a query', async () => {
    const { FakePool, instances } = createFakePool();
    const db = createDatabase('url', { Pool: FakePool, logger: silentLogger });

    await expect(db.query('SELECT $1', [1])).resolves.toEqual([{ id: 1 }]);
    expect(instances[0].query).toHaveBeenCalledWith('SELECT $1', [1]);
  });

  it('defaults query parameters to an empty list', async () => {
    const { FakePool, instances } = createFakePool();
    await createDatabase('url', { Pool: FakePool, logger: silentLogger }).query('SELECT 1');
    expect(instances[0].query).toHaveBeenCalledWith('SELECT 1', []);
  });

  it('logs idle connection errors instead of crashing', () => {
    const { FakePool, instances } = createFakePool();
    createDatabase('url', { Pool: FakePool, logger: silentLogger });
    instances[0].handlers.error(new Error('terminated'));
    expect(silentLogger.error).toHaveBeenCalledWith('Database pool error: terminated');
  });

  it('closes the pool', async () => {
    const { FakePool, instances } = createFakePool();
    await createDatabase('url', { Pool: FakePool, logger: silentLogger }).close();
    expect(instances[0].end).toHaveBeenCalled();
  });
});
