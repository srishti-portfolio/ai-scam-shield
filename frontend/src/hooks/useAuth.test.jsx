import { renderHook } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { AuthContext } from '../context/authContext.js';
import { createAuthValue } from '../test/helpers.jsx';
import { useAuth } from './useAuth.js';

describe('useAuth', () => {
  it('returns the auth context value', () => {
    const value = createAuthValue();
    const { result } = renderHook(useAuth, {
      wrapper: ({ children }) => <AuthContext value={value}>{children}</AuthContext>,
    });
    expect(result.current).toBe(value);
  });

  it('throws a clear error outside the provider', () => {
    vi.spyOn(console, 'error').mockImplementation(() => {});
    expect(() => renderHook(useAuth)).toThrow('useAuth must be used inside <AuthProvider>.');
  });
});
