import { describe, expect, it } from 'vitest';
import { toBlocks } from './text.js';

describe('toBlocks', () => {
  it('splits paragraphs on blank lines and keeps line breaks', () => {
    expect(toBlocks('First line\nsecond line\n\nNext paragraph')).toEqual([
      { type: 'paragraph', lines: ['First line', 'second line'] },
      { type: 'paragraph', lines: ['Next paragraph'] },
    ]);
  });

  it('turns blocks of "- " lines into lists', () => {
    expect(toBlocks('Do this:\n\n- Hang up\n  - Call your bank')).toEqual([
      { type: 'paragraph', lines: ['Do this:'] },
      { type: 'list', items: ['Hang up', 'Call your bank'] },
    ]);
  });

  it('treats a block mixing text and bullets as a paragraph', () => {
    expect(toBlocks('Steps\n- one')).toEqual([{ type: 'paragraph', lines: ['Steps', '- one'] }]);
  });

  it('ignores empty input and whitespace-only blocks', () => {
    expect(toBlocks('')).toEqual([]);
    expect(toBlocks('\n\n   \n\n')).toEqual([]);
  });
});
