import { use } from 'react';
import { AuthContext } from '../context/authContext.js';

/**
 * @returns {import('../context/authContext.js').AuthContextValue}
 */
export function useAuth() {
  const value = use(AuthContext);
  if (!value) throw new Error('useAuth must be used inside <AuthProvider>.');
  return value;
}
