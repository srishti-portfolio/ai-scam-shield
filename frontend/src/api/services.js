import { apiRequest } from './client.js';

/** One function per backend endpoint, so pages never build URLs themselves. */

export const authApi = Object.freeze({
  login: (credentials) => apiRequest('/api/auth/login', { method: 'POST', body: credentials }),
  signup: (details) => apiRequest('/api/auth/signup', { method: 'POST', body: details }),
  me: ({ signal } = {}) => apiRequest('/api/auth/me', { signal }),
});

export const profileApi = Object.freeze({
  update: (changes) => apiRequest('/api/profile', { method: 'PATCH', body: changes }),
  changePassword: (passwords) =>
    apiRequest('/api/profile/password', { method: 'PUT', body: passwords }),
  deleteAccount: (currentPassword) =>
    apiRequest('/api/profile', { method: 'DELETE', body: { currentPassword } }),
});

export const analysisApi = Object.freeze({
  analyze: ({ kind, content }) =>
    apiRequest('/api/analyze', { method: 'POST', body: { kind, content } }),
});

export const assistantApi = Object.freeze({
  /** Leave out conversationId to start a new conversation. */
  chat: ({ message, conversationId }) =>
    apiRequest('/api/assistant/chat', { method: 'POST', body: { message, conversationId } }),
});

const conversationPath = (id) => `/api/conversations/${encodeURIComponent(id)}`;

export const conversationsApi = Object.freeze({
  list: ({ signal } = {}) => apiRequest('/api/conversations', { signal }),
  get: (id, { signal } = {}) => apiRequest(conversationPath(id), { signal }),
  remove: (id) => apiRequest(conversationPath(id), { method: 'DELETE' }),
});

export const historyApi = Object.freeze({
  list: ({ kind, limit, offset = 0, signal } = {}) => {
    const params = new URLSearchParams({ offset: String(offset) });
    if (limit) params.set('limit', String(limit));
    if (kind) params.set('kind', kind);
    return apiRequest(`/api/history?${params}`, { signal });
  },
  remove: (id) => apiRequest(`/api/history/${encodeURIComponent(id)}`, { method: 'DELETE' }),
  clear: () => apiRequest('/api/history', { method: 'DELETE' }),
});
