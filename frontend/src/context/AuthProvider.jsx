import { useCallback, useEffect, useMemo, useState } from 'react';
import { setUnauthorizedHandler } from '../api/client.js';
import { authApi } from '../api/services.js';
import { tokenStorage } from '../utils/tokenStorage.js';
import { AuthContext } from './authContext.js';

const initialState = () => ({ status: tokenStorage.get() ? 'loading' : 'signedOut', user: null });

/**
 * Holds the signed-in user. On load it restores the session from the stored
 * token, and it signs the user out whenever the API reports a 401.
 */
export function AuthProvider({ children }) {
  const [state, setState] = useState(initialState);

  const signOut = useCallback(() => {
    tokenStorage.clear();
    setState({ status: 'signedOut', user: null });
  }, []);

  const startSession = useCallback(({ token, user }) => {
    tokenStorage.set(token);
    setState({ status: 'signedIn', user });
  }, []);

  const login = useCallback(
    async (credentials) => startSession(await authApi.login(credentials)),
    [startSession],
  );
  const signup = useCallback(
    async (details) => startSession(await authApi.signup(details)),
    [startSession],
  );
  const updateUser = useCallback((user) => setState((current) => ({ ...current, user })), []);

  useEffect(() => {
    setUnauthorizedHandler(signOut);
    return () => setUnauthorizedHandler(null);
  }, [signOut]);

  const isRestoring = state.status === 'loading';
  useEffect(() => {
    if (!isRestoring) return undefined;
    const controller = new AbortController();
    authApi
      .me({ signal: controller.signal })
      .then(({ user }) => setState({ status: 'signedIn', user }))
      .catch(() => {
        if (!controller.signal.aborted) signOut();
      });
    return () => controller.abort();
  }, [isRestoring, signOut]);

  const value = useMemo(
    () => ({ ...state, login, signup, startSession, updateUser, signOut }),
    [state, login, signup, startSession, updateUser, signOut],
  );

  return <AuthContext value={value}>{children}</AuthContext>;
}
