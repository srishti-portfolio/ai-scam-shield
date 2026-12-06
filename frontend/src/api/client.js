import { API_BASE_URL, REQUEST_TIMEOUT_MS } from '../config.js';
import { tokenStorage } from '../utils/tokenStorage.js';

const GENERIC_ERROR = 'Something went wrong. Please try again.';
const NETWORK_ERROR = 'We could not reach the server. Check your connection and try again.';
const TIMEOUT_ERROR = 'The server took too long to respond. Please try again.';

/** An API failure with a message that is safe to show to the user. */
export class ApiError extends Error {
  /**
   * @param {number} status - HTTP status, or 0 when the request never got a response
   * @param {string} message
   * @param {Array<{ field: string, message: string }>} [details]
   */
  constructor(status, message, details = []) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.details = details;
  }
}

let unauthorizedHandler = null;

/** Registers what to do when the server says the session is no longer valid. */
export function setUnauthorizedHandler(handler) {
  unauthorizedHandler = handler;
}

function buildHeaders(token, hasBody) {
  const headers = { Accept: 'application/json' };
  if (hasBody) headers['Content-Type'] = 'application/json';
  if (token) headers.Authorization = `Bearer ${token}`;
  return headers;
}

async function send(url, init, signal) {
  const timeout = AbortSignal.timeout(REQUEST_TIMEOUT_MS);
  try {
    return await fetch(url, {
      ...init,
      signal: signal ? AbortSignal.any([signal, timeout]) : timeout,
    });
  } catch (error) {
    if (signal?.aborted) throw error;
    throw new ApiError(0, error.name === 'TimeoutError' ? TIMEOUT_ERROR : NETWORK_ERROR);
  }
}

/**
 * Sends a JSON request to the backend with the session token attached.
 *
 * @param {string} path - starts with /api
 * @param {{ method?: string, body?: unknown, signal?: AbortSignal }} [options]
 * @returns {Promise<any>} parsed JSON, or null for empty responses
 */
export async function apiRequest(path, { method = 'GET', body, signal } = {}) {
  const token = tokenStorage.get();
  const hasBody = body !== undefined;
  const response = await send(
    `${API_BASE_URL}${path}`,
    {
      method,
      headers: buildHeaders(token, hasBody),
      body: hasBody ? JSON.stringify(body) : undefined,
    },
    signal,
  );
  return readResponse(response, Boolean(token));
}

/** Returns the JSON body, or throws an ApiError carrying the server's message. */
async function readResponse(response, wasSignedIn) {
  if (response.status === 204) return null;
  const data = await response.json().catch(() => null);
  if (response.ok) return data;

  if (response.status === 401 && wasSignedIn) unauthorizedHandler?.();
  const error = data?.error ?? {};
  throw new ApiError(response.status, error.message ?? GENERIC_ERROR, error.details);
}
