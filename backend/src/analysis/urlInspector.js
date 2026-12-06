/**
 * Structural checks on URLs. Nothing here fetches the URL: visiting
 * attacker-controlled links from the server would be a security risk (SSRF).
 */

const URL_IN_TEXT_PATTERN = /\b(?:https?:\/\/|www\.)[^\s<>"'`]+/gi;
const TRAILING_PUNCTUATION = /[.,;:!?)\]}'"]+$/;
const MAX_URLS_PER_CHECK = 20;

const SHORTENER_DOMAINS = new Set([
  'bit.ly',
  'tinyurl.com',
  't.co',
  'goo.gl',
  'cutt.ly',
  'is.gd',
  'rb.gy',
  'ow.ly',
  'shorturl.at',
  'tiny.cc',
  'buff.ly',
  'rebrand.ly',
  't.ly',
]);

const SUSPICIOUS_TLDS = new Set([
  'zip',
  'mov',
  'xyz',
  'top',
  'click',
  'tk',
  'ml',
  'ga',
  'cf',
  'gq',
  'work',
  'rest',
  'cam',
  'icu',
  'buzz',
  'monster',
  'sbs',
  'cfd',
  'lol',
  'support',
]);

/** Second-level labels under which domains are registered (e.g. sbi.co.in). */
const SECOND_LEVEL_SUFFIXES = new Set([
  'co.in',
  'gov.in',
  'org.in',
  'net.in',
  'ac.in',
  'co.uk',
  'org.uk',
  'gov.uk',
  'com.au',
  'co.jp',
  'com.br',
  'co.za',
  'com.sg',
]);

/** Brands often impersonated, keyed by how they appear in a domain. */
const BRANDS = {
  paypal: { name: 'PayPal', domains: ['paypal.com'] },
  amazon: { name: 'Amazon', domains: ['amazon.com', 'amazon.in', 'amazon.co.uk'] },
  apple: { name: 'Apple', domains: ['apple.com', 'icloud.com'] },
  google: { name: 'Google', domains: ['google.com', 'gmail.com'] },
  microsoft: { name: 'Microsoft', domains: ['microsoft.com', 'live.com', 'office.com'] },
  netflix: { name: 'Netflix', domains: ['netflix.com'] },
  facebook: { name: 'Facebook', domains: ['facebook.com'] },
  instagram: { name: 'Instagram', domains: ['instagram.com'] },
  whatsapp: { name: 'WhatsApp', domains: ['whatsapp.com'] },
  flipkart: { name: 'Flipkart', domains: ['flipkart.com'] },
  paytm: { name: 'Paytm', domains: ['paytm.com'] },
  phonepe: { name: 'PhonePe', domains: ['phonepe.com'] },
  sbi: { name: 'SBI', domains: ['sbi.co.in', 'onlinesbi.sbi', 'sbi.bank.in'] },
  hdfc: { name: 'HDFC Bank', domains: ['hdfcbank.com', 'hdfc.bank.in'] },
  icici: { name: 'ICICI Bank', domains: ['icicibank.com', 'icici.bank.in'] },
  irctc: { name: 'IRCTC', domains: ['irctc.co.in'] },
  fedex: { name: 'FedEx', domains: ['fedex.com'] },
  dhl: { name: 'DHL', domains: ['dhl.com'] },
};

/** Characters scammers swap in to make a domain look like a brand. */
const LOOKALIKE_CHARACTERS = { 0: 'o', 1: 'l', 3: 'e', 5: 's', 7: 't', 8: 'b', '@': 'a' };

const RISKY_PATH_WORDS =
  /\b(login|signin|verify|update|secure|account|kyc|wallet|reward|claim|unlock)\b/i;

/**
 * Parses user input as an http(s) URL, adding https:// when no scheme is given.
 *
 * @param {string} raw
 * @returns {URL | null}
 */
export function normalizeUrl(raw) {
  const candidate = raw.trim();
  if (!candidate || /\s/.test(candidate)) return null;

  const hasScheme = /^[a-z][a-z0-9+.-]*:/i.test(candidate);
  if (hasScheme && !/^https?:\/\//i.test(candidate)) return null;

  try {
    const url = new URL(hasScheme ? candidate : `https://${candidate}`);
    return url.hostname.includes('.') ? url : null;
  } catch {
    return null;
  }
}

/**
 * Finds http(s) and www. links inside free text.
 *
 * @param {string} text
 * @returns {URL[]} unique URLs, at most 20
 */
export function extractUrls(text) {
  const found = new Map();
  for (const match of text.matchAll(URL_IN_TEXT_PATTERN)) {
    const url = normalizeUrl(match[0].replace(TRAILING_PUNCTUATION, ''));
    if (url) found.set(url.href, url);
    if (found.size >= MAX_URLS_PER_CHECK) break;
  }
  return [...found.values()];
}

/**
 * Returns the part of a hostname that someone actually registered,
 * e.g. "login.sbi.co.in" -> "sbi.co.in".
 *
 * @param {string} hostname
 */
export function getRegistrableDomain(hostname) {
  const labels = hostname.toLowerCase().split('.').filter(Boolean);
  const lastTwo = labels.slice(-2).join('.');
  const keep = SECOND_LEVEL_SUFFIXES.has(lastTwo) ? 3 : 2;
  return labels.slice(-keep).join('.');
}

/**
 * Returns the display name of the brand a hostname pretends to be, when it
 * is not one of that brand's real domains.
 *
 * @param {string} hostname
 * @returns {string | null} e.g. "PayPal"
 */
export function findImpersonatedBrand(hostname) {
  const registrable = getRegistrableDomain(hostname);
  const flattened = hostname
    .toLowerCase()
    .replace(/[013578@]/g, (char) => LOOKALIKE_CHARACTERS[char])
    .replace(/[-.]/g, '');

  for (const [key, { name, domains }] of Object.entries(BRANDS)) {
    const ownsDomain = domains.some(
      (domain) => registrable === domain || hostname.endsWith(`.${domain}`),
    );
    if (!ownsDomain && flattened.includes(key)) return name;
  }
  return null;
}

const isIpAddress = (hostname) =>
  /^\d{1,3}(\.\d{1,3}){3}$/.test(hostname) || hostname.startsWith('[');

/**
 * Each check returns a finding (without an id) when the URL fails it.
 * @type {Array<{ id: string, weight: number, check: (url: URL) => { title: string, explanation: string } | null }>}
 */
const URL_CHECKS = [
  {
    id: 'insecureConnection',
    weight: 10,
    check: (url) =>
      url.protocol === 'http:' && {
        title: 'Link does not use a secure connection',
        explanation: 'The address starts with http:// so anything you type could be intercepted.',
      },
  },
  {
    id: 'ipAddressHost',
    weight: 30,
    check: (url) =>
      isIpAddress(url.hostname) && {
        title: 'Link uses a raw IP address instead of a name',
        explanation:
          'Real companies use their brand name in links. A bare number hides who owns the site.',
      },
  },
  {
    id: 'punycode',
    weight: 30,
    check: (url) =>
      url.hostname.includes('xn--') && {
        title: 'Domain uses look-alike international characters',
        explanation:
          'Some letters can be swapped for identical-looking foreign characters to copy a real domain.',
      },
  },
  {
    id: 'brandLookalike',
    weight: 40,
    check: (url) => {
      const brand = findImpersonatedBrand(url.hostname);
      return (
        brand && {
          title: `Domain pretends to be ${brand}`,
          explanation: `The link mentions ${brand} but is not one of ${brand}'s official websites.`,
        }
      );
    },
  },
  {
    id: 'hiddenDestination',
    weight: 30,
    check: (url) =>
      Boolean(url.username) && {
        title: 'Link hides its real destination',
        explanation:
          'Text before an "@" in a link is ignored by the browser, so the visible name is a decoy.',
      },
  },
  {
    id: 'urlShortener',
    weight: 15,
    check: (url) =>
      SHORTENER_DOMAINS.has(getRegistrableDomain(url.hostname)) && {
        title: 'Shortened link hides where it goes',
        explanation: 'Link shorteners are often used to disguise malicious websites.',
      },
  },
  {
    id: 'suspiciousTld',
    weight: 20,
    check: (url) =>
      SUSPICIOUS_TLDS.has(url.hostname.split('.').pop()) && {
        title: 'Uses a domain ending popular with scammers',
        explanation:
          'Cheap domain endings like this one are frequently used for short-lived scam sites.',
      },
  },
  {
    id: 'riskyKeywords',
    weight: 10,
    check: (url) =>
      RISKY_PATH_WORDS.test(`${url.hostname} ${url.pathname}`) && {
        title: 'Link asks you to log in, verify or claim something',
        explanation:
          'Words like "verify", "login" or "claim" in an unknown link are a common phishing pattern.',
      },
  },
  {
    id: 'complexHostname',
    weight: 10,
    check: (url) =>
      (url.hostname.split('.').length >= 5 || (url.hostname.match(/-/g) ?? []).length >= 3) && {
        title: 'Unusually complicated web address',
        explanation: 'Long chains of sub-domains or hyphens are used to bury a fake domain.',
      },
  },
];

/**
 * Runs every structural check against one URL.
 *
 * @param {URL} url
 * @returns {Array<{ id: string, weight: number, title: string, evidence: string, explanation: string }>}
 */
export function inspectUrl(url) {
  return URL_CHECKS.flatMap(({ id, weight, check }) => {
    const finding = check(url);
    return finding ? [{ id, weight, evidence: url.href, ...finding }] : [];
  });
}
