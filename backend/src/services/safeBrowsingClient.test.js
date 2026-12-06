import { describe, expect, it, vi } from 'vitest';
import { silentLogger } from '../../test/fakes.js';
import { createSafeBrowsingClient } from './safeBrowsingClient.js';

const jsonResponse = (body, ok = true, status = 200) => ({ ok, status, json: async () => body });

function createClient(fetchImpl, apiKey = 'secret key') {
  return createSafeBrowsingClient({ apiKey, fetchImpl, logger: silentLogger });
}

describe('createSafeBrowsingClient', () => {
  it('skips the call when there are no URLs', async () => {
    const fetchImpl = vi.fn();
    await expect(createClient(fetchImpl).check([])).resolves.toEqual({
      status: 'skipped',
      matches: [],
    });
    expect(fetchImpl).not.toHaveBeenCalled();
  });

  it('reports unavailable when no API key is configured', async () => {
    const fetchImpl = vi.fn();
    const client = createSafeBrowsingClient({ apiKey: undefined, fetchImpl, logger: silentLogger });
    await expect(client.check(['https://a.com'])).resolves.toEqual({
      status: 'unavailable',
      matches: [],
    });
    expect(fetchImpl).not.toHaveBeenCalled();
  });

  it('returns clean when Google has no matches', async () => {
    const fetchImpl = vi.fn().mockResolvedValue(jsonResponse({}));
    await expect(createClient(fetchImpl).check(['https://a.com'])).resolves.toEqual({
      status: 'clean',
      matches: [],
    });

    const [url, options] = fetchImpl.mock.calls[0];
    expect(url).toContain('key=secret%20key');
    expect(JSON.parse(options.body).threatInfo.threatEntries).toEqual([{ url: 'https://a.com' }]);
  });

  it('returns unique flagged URLs', async () => {
    const matches = [
      { threat: { url: 'http://bad.com/' } },
      { threat: { url: 'http://bad.com/' } },
    ];
    const fetchImpl = vi.fn().mockResolvedValue(jsonResponse({ matches }));
    await expect(createClient(fetchImpl).check(['http://bad.com/'])).resolves.toEqual({
      status: 'flagged',
      matches: ['http://bad.com/'],
    });
  });

  it('degrades gracefully on HTTP errors and network failures', async () => {
    const httpError = vi.fn().mockResolvedValue(jsonResponse({}, false, 403));
    const networkError = vi.fn().mockRejectedValue(new Error('offline'));

    await expect(createClient(httpError).check(['https://a.com'])).resolves.toEqual({
      status: 'unavailable',
      matches: [],
    });
    await expect(createClient(networkError).check(['https://a.com'])).resolves.toEqual({
      status: 'unavailable',
      matches: [],
    });
    expect(silentLogger.warn).toHaveBeenCalled();
  });
});
