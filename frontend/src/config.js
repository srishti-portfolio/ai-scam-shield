/**
 * Base URL of the backend. Empty in development, where Vite proxies /api.
 * Trailing slashes are removed so paths can always start with "/api".
 *
 * @param {string | undefined} value
 */
export function resolveApiBaseUrl(value) {
  return (value ?? '').trim().replace(/\/+$/, '');
}

export const API_BASE_URL = resolveApiBaseUrl(import.meta.env.VITE_API_URL);

/** Render's free tier can take close to a minute to wake up. */
export const REQUEST_TIMEOUT_MS = 60_000;
