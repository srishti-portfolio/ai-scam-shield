import { describe, expect, it } from 'vitest';
import { API_BASE_URL, REQUEST_TIMEOUT_MS, resolveApiBaseUrl } from './config.js';

describe('resolveApiBaseUrl', () => {
  it('is empty when no URL is configured, so Vite proxies /api', () => {
    expect(resolveApiBaseUrl(undefined)).toBe('');
    expect(resolveApiBaseUrl('  ')).toBe('');
  });

  it('removes trailing slashes', () => {
    expect(resolveApiBaseUrl(' https://api.onrender.com// ')).toBe('https://api.onrender.com');
  });
});

describe('config values', () => {
  it('exposes a string base URL and a timeout long enough for a cold start', () => {
    expect(typeof API_BASE_URL).toBe('string');
    expect(REQUEST_TIMEOUT_MS).toBeGreaterThanOrEqual(30_000);
  });
});
