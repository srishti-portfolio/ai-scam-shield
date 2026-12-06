import { afterEach, describe, expect, it, vi } from 'vitest';
import { jsonResponse } from '../test/helpers.jsx';
import { tokenStorage } from '../utils/tokenStorage.js';
import { ApiError, apiRequest, setUnauthorizedHandler } from './client.js';

function mockFetch(implementation) {
  const fetchMock = vi.fn(implementation);
  vi.stubGlobal('fetch', fetchMock);
  return fetchMock;
}

afterEach(() => setUnauthorizedHandler(null));

describe('apiRequest', () => {
  it('sends JSON with the session token and returns the parsed body', async () => {
    tokenStorage.set('token-123');
    const fetchMock = mockFetch(async () => jsonResponse(200, { ok: true }));

    await expect(apiRequest('/api/analyze', { method: 'POST', body: { a: 1 } })).resolves.toEqual({
      ok: true,
    });

    const [url, init] = fetchMock.mock.calls[0];
    expect(url).toBe('/api/analyze');
    expect(init.method).toBe('POST');
    expect(init.body).toBe('{"a":1}');
    expect(init.headers).toEqual({
      Accept: 'application/json',
      'Content-Type': 'application/json',
      Authorization: 'Bearer token-123',
    });
    expect(init.signal).toBeDefined();
  });

  it('sends GET requests without a body or token when signed out', async () => {
    const fetchMock = mockFetch(async () => jsonResponse(200, []));
    await apiRequest('/api/health');
    const [, init] = fetchMock.mock.calls[0];
    expect(init).toMatchObject({ method: 'GET', body: undefined });
    expect(init.headers).toEqual({ Accept: 'application/json' });
  });

  it('returns null for 204 responses', async () => {
    mockFetch(async () => new Response(null, { status: 204 }));
    await expect(apiRequest('/api/history', { method: 'DELETE' })).resolves.toBeNull();
  });

  it('throws an ApiError with the server message and field details', async () => {
    const details = [{ field: 'email', message: 'Taken' }];
    mockFetch(async () => jsonResponse(409, { error: { message: 'Email in use', details } }));

    const error = await apiRequest('/api/auth/signup').catch((caught) => caught);
    expect(error).toBeInstanceOf(ApiError);
    expect(error).toMatchObject({ status: 409, message: 'Email in use', details });
  });

  it('falls back to a generic message when the body is not JSON', async () => {
    mockFetch(async () => new Response('Bad gateway', { status: 502 }));
    await expect(apiRequest('/api/x')).rejects.toMatchObject({
      status: 502,
      message: 'Something went wrong. Please try again.',
      details: [],
    });
  });

  it('calls the unauthorized handler on a 401 when a token was sent', async () => {
    const handler = vi.fn();
    setUnauthorizedHandler(handler);
    tokenStorage.set('expired');
    mockFetch(async () => jsonResponse(401, { error: { message: 'Session expired' } }));

    await expect(apiRequest('/api/auth/me')).rejects.toMatchObject({ status: 401 });
    expect(handler).toHaveBeenCalledOnce();
  });

  it('does not sign anyone out for a failed login', async () => {
    const handler = vi.fn();
    setUnauthorizedHandler(handler);
    mockFetch(async () => jsonResponse(401, { error: { message: 'Wrong email or password' } }));

    await expect(apiRequest('/api/auth/login')).rejects.toThrow('Wrong email or password');
    expect(handler).not.toHaveBeenCalled();
  });

  it('reports network failures in plain language', async () => {
    mockFetch(async () => {
      throw new TypeError('Failed to fetch');
    });
    await expect(apiRequest('/api/x')).rejects.toMatchObject({
      status: 0,
      message: expect.stringMatching(/could not reach the server/),
    });
  });

  it('reports timeouts in plain language', async () => {
    mockFetch(async () => {
      throw new DOMException('Timed out', 'TimeoutError');
    });
    await expect(apiRequest('/api/x')).rejects.toThrow('took too long');
  });

  it('rethrows aborts from the caller untouched', async () => {
    const controller = new AbortController();
    controller.abort();
    const abortError = new DOMException('Aborted', 'AbortError');
    mockFetch(async () => {
      throw abortError;
    });
    await expect(apiRequest('/api/x', { signal: controller.signal })).rejects.toBe(abortError);
  });
});
