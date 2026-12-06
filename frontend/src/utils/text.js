const LIST_ITEM = /^\s*-\s+/;

/**
 * Splits plain text into paragraphs and "- " bullet lists.
 *
 * @param {string} text
 * @returns {Array<{ type: 'list', items: string[] } | { type: 'paragraph', lines: string[] }>}
 */
export function toBlocks(text) {
  return text
    .split(/\n{2,}/)
    .map((block) => block.split('\n').filter((line) => line.trim()))
    .filter((lines) => lines.length > 0)
    .map((lines) =>
      lines.every((line) => LIST_ITEM.test(line))
        ? { type: 'list', items: lines.map((line) => line.replace(LIST_ITEM, '')) }
        : { type: 'paragraph', lines },
    );
}
