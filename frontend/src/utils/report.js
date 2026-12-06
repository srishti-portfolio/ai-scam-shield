const SAFE_BROWSING_NOTES = {
  clean: ' Google Safe Browsing found no match for the link.',
  flagged: ' Google Safe Browsing lists this link as dangerous.',
};

/**
 * One line telling the user which checks produced a result, so they know
 * when the AI was not involved.
 *
 * @param {{ ai: boolean, safeBrowsing: string }} sources
 */
export function describeSources({ ai, safeBrowsing }) {
  const base = ai
    ? 'Analysed by Google Gemini together with our rule-based checks.'
    : 'AI analysis was unavailable, so this result comes from our rule-based checks only.';
  return base + (SAFE_BROWSING_NOTES[safeBrowsing] ?? '');
}
