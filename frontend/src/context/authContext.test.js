import { renderHook } from '@testing-library/react';
import { use } from 'react';
import { describe, expect, it } from 'vitest';
import { AuthContext } from './authContext.js';

describe('AuthContext', () => {
  it('is null outside a provider, so useAuth can report misuse', () => {
    const { result } = renderHook(() => use(AuthContext));
    expect(result.current).toBeNull();
  });
});
