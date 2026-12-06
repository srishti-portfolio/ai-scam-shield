const ENDPOINT = 'https://safebrowsing.googleapis.com/v4/threatMatches:find';
const MAX_URLS = 20;

const THREAT_INFO = {
  threatTypes: [
    'MALWARE',
    'SOCIAL_ENGINEERING',
    'UNWANTED_SOFTWARE',
    'POTENTIALLY_HARMFUL_APPLICATION',
  ],
  platformTypes: ['ANY_PLATFORM'],
  threatEntryTypes: ['URL'],
};

/**
 * Checks URLs against Google Safe Browsing. The feature is optional: without
 * an API key, or if Google is unreachable, the check reports "unavailable"
 * and the rest of the analysis carries on.
 *
 * @param {{ apiKey?: string, fetchImpl?: typeof fetch, timeoutMs?: number, logger?: Pick<Console, 'warn'> }} options
 */
export function createSafeBrowsingClient({
  apiKey,
  fetchImpl = fetch,
  timeoutMs = 5_000,
  logger = console,
}) {
  return {
    /**
     * @param {string[]} urls
     * @returns {Promise<{ status: 'flagged' | 'clean' | 'skipped' | 'unavailable', matches: string[] }>}
     */
    async check(urls) {
      if (urls.length === 0) return { status: 'skipped', matches: [] };
      if (!apiKey) return { status: 'unavailable', matches: [] };

      try {
        const response = await fetchImpl(`${ENDPOINT}?key=${encodeURIComponent(apiKey)}`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            client: { clientId: 'ai-scam-shield', clientVersion: '1.0.0' },
            threatInfo: {
              ...THREAT_INFO,
              threatEntries: urls.slice(0, MAX_URLS).map((url) => ({ url })),
            },
          }),
          signal: AbortSignal.timeout(timeoutMs),
        });
        if (!response.ok) throw new Error(`Safe Browsing responded with ${response.status}`);

        const data = await response.json();
        const matches = [
          ...new Set((data.matches ?? []).map((match) => match.threat?.url).filter(Boolean)),
        ];
        return { status: matches.length > 0 ? 'flagged' : 'clean', matches };
      } catch (error) {
        logger.warn(`Safe Browsing check failed: ${error.message}`);
        return { status: 'unavailable', matches: [] };
      }
    },
  };
}
