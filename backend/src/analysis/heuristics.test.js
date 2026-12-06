import { describe, expect, it } from 'vitest';
import { analyzeHeuristics } from './heuristics.js';

const ids = (result) => result.flags.map((flag) => flag.id);

describe('analyzeHeuristics', () => {
  it('scores a classic OTP phishing SMS as high risk', () => {
    const result = analyzeHeuristics({
      kind: 'message',
      content:
        'Dear customer, your SBI account will be blocked within 24 hours. Update KYC at http://sbi-kyc.xyz and share the OTP to confirm.',
    });

    expect(ids(result)).toEqual(
      expect.arrayContaining([
        'credentialRequest',
        'urgency',
        'threat',
        'kycUpdate',
        'genericGreeting',
        'brandLookalike',
      ]),
    );
    expect(result.score).toBe(100);
    expect(result.urls).toEqual(['http://sbi-kyc.xyz/']);
  });

  it('finds nothing in an ordinary message', () => {
    const result = analyzeHeuristics({
      kind: 'message',
      content: 'Lunch at 1pm tomorrow? I will book the table.',
    });
    expect(result).toEqual({ flags: [], urls: [], score: 0 });
  });

  it.each([
    ['prize', 'Congratulations, you have won a lucky draw!'],
    ['unusualPayment', 'Pay a small fee using Google Play gift cards.'],
    ['remoteAccess', 'Please install AnyDesk so our engineer can help.'],
    ['jobOffer', 'Part-time job: like YouTube videos and earn ₹5000 daily.'],
    ['secrecy', 'Keep this confidential and do not tell your family.'],
  ])('detects the %s pattern', (id, content) => {
    expect(ids(analyzeHeuristics({ kind: 'message', content }))).toContain(id);
  });

  it('quotes the sentence that triggered a rule', () => {
    const [flag] = analyzeHeuristics({
      kind: 'message',
      content: 'Hi.\nPlease send me the OTP now.\nThanks',
    }).flags;
    expect(flag.evidence).toBe('Please send me the OTP now.');
  });

  it('checks only the URL for link and website checks', () => {
    const result = analyzeHeuristics({ kind: 'link', content: 'bit.ly/claim-prize' });
    expect(result.urls).toEqual(['https://bit.ly/claim-prize']);
    expect(ids(result)).toEqual(expect.arrayContaining(['urlShortener', 'riskyKeywords']));
    expect(ids(result)).not.toContain('prize');
  });

  it('flags an email whose sender name does not match its domain', () => {
    const email =
      'From: "PayPal Support" <alerts@secure-mail.top>\nReply-To: refunds@gmail.com\nSubject: Refund';
    const result = analyzeHeuristics({ kind: 'email', content: email });
    expect(ids(result)).toEqual(expect.arrayContaining(['senderMismatch', 'replyToMismatch']));
    expect(result.flags.find((flag) => flag.id === 'senderMismatch').title).toBe(
      'Sender claims to be PayPal but uses another domain',
    );
  });

  it('trusts an email from the brand’s real domain', () => {
    const email =
      'From: PayPal <service@paypal.com>\nReply-To: help@paypal.com\nYour receipt is attached.';
    expect(analyzeHeuristics({ kind: 'email', content: email }).flags).toEqual([]);
  });

  it('ignores email headers in plain messages', () => {
    const content = 'From: "PayPal" <x@scam.top>';
    expect(ids(analyzeHeuristics({ kind: 'message', content }))).not.toContain('senderMismatch');
  });

  it('counts each rule only once', () => {
    const result = analyzeHeuristics({ kind: 'message', content: 'Urgent! Act now! Urgent!' });
    expect(ids(result)).toEqual(['urgency']);
  });
});
