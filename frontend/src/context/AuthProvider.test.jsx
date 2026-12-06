import { act, renderHook, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { ApiError, apiRequest } from '../api/client.js';
import { authApi } from '../api/services.js';
import { useAuth } from '../hooks/useAuth.js';
import { TEST_USER, jsonResponse, rejectWith } from '../test/helpers.jsx';
import { tokenStorage } from '../utils/tokenStorage.js';
import { AuthProvider } from './AuthProvider.jsx';

vi.mock('../api/services.js', () => ({
  authApi: { login: vi.fn(), signup: vi.fn(), me: vi.fn() },
}));

const renderAuth = () => renderHook(useAuth, { wrapper: AuthProvider });

beforeEach(() => {
  vi.mocked(authApi.me).mockReset();
});

describe('AuthProvider', () => {
  it('starts signed out when there is no stored token', () => {
    const { result } = renderAuth();
    expect(result.current).toMatchObject({ status: 'signedOut', user: null });
    expect(authApi.me).not.toHaveBeenCalled();
  });

  it('restores the session from a stored token', async () => {
    tokenStorage.set('stored');
    authApi.me.mockResolvedValue({ user: TEST_USER });
    const { result } = renderAuth();

    expect(result.current.status).toBe('loading');
    await waitFor(() => expect(result.current.status).toBe('signedIn'));
    expect(result.current.user).toEqual(TEST_USER);
  });

  it('signs out when the stored token is no longer valid', async () => {
    tokenStorage.set('stale');
    authApi.me.mockImplementation(rejectWith(new ApiError(401, 'Session expired')));
    const { result } = renderAuth();

    await waitFor(() => expect(result.current.status).toBe('signedOut'));
    expect(tokenStorage.get()).toBeNull();
  });

  it('logs in, signs up and stores the token', async () => {
    authApi.login.mockResolvedValue({ token: 't1', user: TEST_USER });
    authApi.signup.mockResolvedValue({ token: 't2', user: { ...TEST_USER, name: 'New Person' } });
    const { result } = renderAuth();

    await act(() => result.current.login({ email: TEST_USER.email, password: 'x' }));
    expect(result.current.user.name).toBe('Asha Rao');
    expect(tokenStorage.get()).toBe('t1');

    await act(() => result.current.signup({ name: 'New Person' }));
    expect(result.current.user.name).toBe('New Person');
    expect(tokenStorage.get()).toBe('t2');
  });

  it('updates the user and signs out', () => {
    const { result } = renderAuth();
    act(() => result.current.startSession({ token: 't', user: TEST_USER }));
    act(() => result.current.updateUser({ ...TEST_USER, name: 'Asha R' }));
    expect(result.current).toMatchObject({ status: 'signedIn', user: { name: 'Asha R' } });

    act(() => result.current.signOut());
    expect(result.current).toMatchObject({ status: 'signedOut', user: null });
    expect(tokenStorage.get()).toBeNull();
  });

  it('signs the user out when any API call returns 401', async () => {
    const { result } = renderAuth();
    act(() => result.current.startSession({ token: 't', user: TEST_USER }));
    vi.stubGlobal(
      'fetch',
      vi.fn(async () => jsonResponse(401, { error: { message: 'Expired' } })),
    );

    await act(() => apiRequest('/api/history').catch(() => {}));
    await waitFor(() => expect(result.current.status).toBe('signedOut'));
  });
});
