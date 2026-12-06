/**
 * Converts light Markdown from the model into plain text, so the frontend can
 * render answers as text without injecting HTML.
 *
 * @param {string} text
 * @returns {string}
 */
export function toPlainText(text) {
  return text
    .replace(/\r\n/g, '\n')
    .replace(/^#{1,6}\s+/gm, '')
    .replace(/(\*\*|__)(.+?)\1/g, '$2')
    .replace(/^\s*[*•]\s+/gm, '- ')
    .replace(/`([^`]+)`/g, '$1')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

/**
 * Shortens text to a maximum length, adding an ellipsis when cut.
 *
 * @param {string} text
 * @param {number} maxLength
 */
export function truncate(text, maxLength) {
  if (text.length <= maxLength) return text;
  return `${text.slice(0, maxLength - 1).trimEnd()}…`;
}
