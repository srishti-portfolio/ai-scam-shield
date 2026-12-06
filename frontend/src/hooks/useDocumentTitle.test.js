import { renderHook } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { useDocumentTitle } from './useDocumentTitle.js';

describe('useDocumentTitle', () => {
  it('sets the page title followed by the app name', () => {
    const { rerender } = renderHook(({ title }) => useDocumentTitle(title), {
      initialProps: { title: 'History' },
    });
    expect(document.title).toBe('History · AI Scam Shield');

    rerender({ title: '' });
    expect(document.title).toBe('AI Scam Shield');
  });
});
