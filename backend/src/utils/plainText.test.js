import { describe, expect, it } from 'vitest';
import { toPlainText, truncate } from './plainText.js';

describe('toPlainText', () => {
  it('removes headings, bold and inline code', () => {
    expect(toPlainText('## Tips\n**Never** share your `OTP`.')).toBe('Tips\nNever share your OTP.');
  });

  it('normalises bullet styles to "- "', () => {
    expect(toPlainText('* one\n• two\n- three')).toBe('- one\n- two\n- three');
  });

  it('collapses extra blank lines and Windows line endings', () => {
    expect(toPlainText('a\r\n\r\n\r\n\r\nb')).toBe('a\n\nb');
  });
});

describe('truncate', () => {
  it('leaves short text unchanged', () => {
    expect(truncate('short', 10)).toBe('short');
  });

  it('cuts long text and adds an ellipsis within the limit', () => {
    const result = truncate('abcdefghijklmnop', 8);
    expect(result).toBe('abcdefg…');
    expect(result).toHaveLength(8);
  });
});
