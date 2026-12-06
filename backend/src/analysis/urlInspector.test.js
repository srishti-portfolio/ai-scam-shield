import { describe, expect, it } from 'vitest';
import {
  extractUrls,
  findImpersonatedBrand,
  getRegistrableDomain,
  inspectUrl,
  normalizeUrl,
} from './urlInspector.js';

const flagIds = (raw) => inspectUrl(normalizeUrl(raw)).map((flag) => flag.id);

describe('normalizeUrl', () => {
  it('adds https:// when the scheme is missing', () => {
    expect(normalizeUrl('example.com/login').href).toBe('https://example.com/login');
  });

  it('keeps an explicit http scheme', () => {
    expect(normalizeUrl('http://example.com').protocol).toBe('http:');
  });

  it.each([
    'javascript:alert(1)',
    'ftp://example.com',
    'two words.com',
    'localhost',
    '',
    'https://',
  ])('rejects "%s"', (raw) => {
    expect(normalizeUrl(raw)).toBeNull();
  });
});

describe('extractUrls', () => {
  it('finds links in text and trims trailing punctuation', () => {
    const urls = extractUrls('Visit https://bit.ly/abc, or www.example.com/offer!');
    expect(urls.map((url) => url.href)).toEqual([
      'https://bit.ly/abc',
      'https://www.example.com/offer',
    ]);
  });

  it('removes duplicates', () => {
    expect(extractUrls('https://a.com https://a.com')).toHaveLength(1);
  });

  it('returns an empty list when there are no links', () => {
    expect(extractUrls('Hello, see you tomorrow.')).toEqual([]);
  });

  it('caps the number of links checked', () => {
    const text = Array.from({ length: 30 }, (_, index) => `https://site${index}.com`).join(' ');
    expect(extractUrls(text)).toHaveLength(20);
  });
});

describe('getRegistrableDomain', () => {
  it.each([
    ['login.example.com', 'example.com'],
    ['secure.sbi.co.in', 'sbi.co.in'],
    ['example.com', 'example.com'],
    ['a.b.example.co.uk', 'example.co.uk'],
  ])('%s -> %s', (hostname, expected) => {
    expect(getRegistrableDomain(hostname)).toBe(expected);
  });
});

describe('findImpersonatedBrand', () => {
  it('spots a brand name on a domain the brand does not own', () => {
    expect(findImpersonatedBrand('paypal-security-check.com')).toBe('PayPal');
  });

  it('spots digit-for-letter look-alikes', () => {
    expect(findImpersonatedBrand('amaz0n-rewards.in')).toBe('Amazon');
  });

  it('accepts the brand’s real domains and their subdomains', () => {
    expect(findImpersonatedBrand('www.paypal.com')).toBeNull();
    expect(findImpersonatedBrand('retail.onlinesbi.sbi')).toBeNull();
  });

  it('ignores domains unrelated to any brand', () => {
    expect(findImpersonatedBrand('my-bakery.com')).toBeNull();
  });
});

describe('inspectUrl', () => {
  it('finds nothing wrong with a normal https link', () => {
    expect(flagIds('https://www.wikipedia.org/wiki/Phishing')).toEqual([]);
  });

  it('flags an insecure http link', () => {
    expect(flagIds('http://example.com')).toContain('insecureConnection');
  });

  it('flags raw IP addresses', () => {
    expect(flagIds('http://192.168.10.5/login')).toContain('ipAddressHost');
  });

  it('flags punycode domains', () => {
    expect(flagIds('https://xn--pypal-4ve.com')).toContain('punycode');
  });

  it('flags a link that hides its destination behind "@"', () => {
    expect(flagIds('https://paypal.com@evil.example/')).toContain('hiddenDestination');
  });

  it('flags link shorteners', () => {
    expect(flagIds('https://bit.ly/3abc')).toContain('urlShortener');
  });

  it('flags a typical fake KYC link with several signals', () => {
    expect(flagIds('sbi-kyc-update.xyz/verify')).toEqual(
      expect.arrayContaining(['brandLookalike', 'suspiciousTld', 'riskyKeywords']),
    );
  });

  it('flags complicated hostnames', () => {
    expect(flagIds('https://a.b.c.d.example.com')).toContain('complexHostname');
    expect(flagIds('https://get-free-gift-now.com')).toContain('complexHostname');
  });

  it('quotes the URL as evidence and gives a plain explanation', () => {
    const [flag] = inspectUrl(normalizeUrl('http://example.com'));
    expect(flag).toMatchObject({ evidence: 'http://example.com/', weight: expect.any(Number) });
    expect(flag.explanation.length).toBeGreaterThan(10);
  });
});
