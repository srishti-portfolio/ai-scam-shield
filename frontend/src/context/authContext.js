import { createContext } from 'react';

/**
 * @typedef {{ id: string, name: string, email: string, avatar: string | null, createdAt: string }} User
 * @typedef {{
 *   status: 'loading' | 'signedIn' | 'signedOut',
 *   user: User | null,
 *   login: (credentials: { email: string, password: string }) => Promise<void>,
 *   signup: (details: { name: string, email: string, password: string, acceptPrivacy: boolean }) => Promise<void>,
 *   startSession: (session: { token: string, user: User }) => void,
 *   updateUser: (user: User) => void,
 *   signOut: () => void
 * }} AuthContextValue
 */

/** @type {import('react').Context<AuthContextValue | null>} */
export const AuthContext = createContext(null);
