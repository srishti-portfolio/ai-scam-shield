import { beforeEach, describe, expect, it, vi } from 'vitest';
import { apiRequest } from './client.js';
import {
  analysisApi,
  assistantApi,
  authApi,
  conversationsApi,
  historyApi,
  profileApi,
} from './services.js';

vi.mock('./client.js', () => ({ apiRequest: vi.fn() }));

beforeEach(() => {
  apiRequest.mockReset();
  apiRequest.mockResolvedValue({});
});

describe('authApi', () => {
  it('maps each call to its endpoint', async () => {
    const signal = new AbortController().signal;
    await authApi.login({ email: 'a@b.co', password: 'p' });
    await authApi.signup({ name: 'A' });
    await authApi.me({ signal });
    await authApi.me();

    expect(apiRequest.mock.calls).toEqual([
      ['/api/auth/login', { method: 'POST', body: { email: 'a@b.co', password: 'p' } }],
      ['/api/auth/signup', { method: 'POST', body: { name: 'A' } }],
      ['/api/auth/me', { signal }],
      ['/api/auth/me', { signal: undefined }],
    ]);
  });
});

describe('profileApi', () => {
  it('updates details, changes the password and deletes the account', async () => {
    await profileApi.update({ name: 'B' });
    await profileApi.changePassword({ currentPassword: 'x', newPassword: 'y' });
    await profileApi.deleteAccount('x');

    expect(apiRequest.mock.calls).toEqual([
      ['/api/profile', { method: 'PATCH', body: { name: 'B' } }],
      [
        '/api/profile/password',
        { method: 'PUT', body: { currentPassword: 'x', newPassword: 'y' } },
      ],
      ['/api/profile', { method: 'DELETE', body: { currentPassword: 'x' } }],
    ]);
  });
});

describe('analysisApi and assistantApi', () => {
  it('send only the fields the API accepts', async () => {
    await analysisApi.analyze({ kind: 'link', content: 'x.com', extra: true });
    await assistantApi.chat({ message: 'Hi', conversationId: 'c1', extra: true });

    expect(apiRequest.mock.calls).toEqual([
      ['/api/analyze', { method: 'POST', body: { kind: 'link', content: 'x.com' } }],
      ['/api/assistant/chat', { method: 'POST', body: { message: 'Hi', conversationId: 'c1' } }],
    ]);
  });
});

describe('conversationsApi', () => {
  it('lists, opens and deletes conversations', async () => {
    const signal = new AbortController().signal;
    await conversationsApi.list({ signal });
    await conversationsApi.list();
    await conversationsApi.get('c/1', { signal });
    await conversationsApi.get('c1');
    await conversationsApi.remove('c1');

    expect(apiRequest.mock.calls).toEqual([
      ['/api/conversations', { signal }],
      ['/api/conversations', { signal: undefined }],
      ['/api/conversations/c%2F1', { signal }],
      ['/api/conversations/c1', { signal: undefined }],
      ['/api/conversations/c1', { method: 'DELETE' }],
    ]);
  });
});

describe('historyApi', () => {
  it('builds the list query from the given options', async () => {
    await historyApi.list({ kind: 'email', limit: 20, offset: 40 });
    await historyApi.list();

    expect(apiRequest.mock.calls[0][0]).toBe('/api/history?offset=40&limit=20&kind=email');
    expect(apiRequest.mock.calls[1][0]).toBe('/api/history?offset=0');
  });

  it('removes one entry, encoding its id, and clears everything', async () => {
    await historyApi.remove('a/b');
    await historyApi.clear();

    expect(apiRequest.mock.calls).toEqual([
      ['/api/history/a%2Fb', { method: 'DELETE' }],
      ['/api/history', { method: 'DELETE' }],
    ]);
  });
});
