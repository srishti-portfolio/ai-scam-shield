import { URL_KINDS } from '../constants.js';
import { truncate } from '../utils/plainText.js';
import {
  extractUrls,
  findImpersonatedBrand,
  getRegistrableDomain,
  inspectUrl,
  normalizeUrl,
} from './urlInspector.js';

const MAX_EVIDENCE_LENGTH = 140;

/** Text patterns common in scams. Weights add up to the rule-based score. */
const TEXT_RULES = [
  {
    id: 'credentialRequest',
    weight: 35,
    pattern:
      /\b(share|send|enter|provide|confirm|tell|give|reply with)\b[^.\n]{0,40}\b(otp|one[- ]time (?:password|code)|pin|cvv|password|passcode|verification code|card (?:number|details))\b/i,
    title: 'Asks you to share a password, OTP or PIN',
    explanation:
      'Banks and real companies never ask for an OTP, PIN or password by message, email or call.',
  },
  {
    id: 'urgency',
    weight: 15,
    pattern:
      /\b(urgent(?:ly)?|immediately|within \d+\s*(?:hours?|hrs?|minutes?|mins?)|act now|last chance|expires? (?:today|soon)|final (?:notice|warning)|right away)\b/i,
    title: 'Pressures you to act quickly',
    explanation: 'Scammers create panic so you act before thinking or checking with someone.',
  },
  {
    id: 'threat',
    weight: 20,
    pattern:
      /\b(account (?:will be |has been |is )?(?:suspended|blocked|locked|closed|deactivated)|legal action|arrest(?:ed)?|police case|penalty|fine of)\b/i,
    title: 'Threatens you with a penalty or a blocked account',
    explanation:
      'Threats of arrest, fines or blocked accounts are used to frighten people into paying.',
  },
  {
    id: 'prize',
    weight: 25,
    pattern:
      /\b(you(?:'ve| have)? won|winner|lottery|jackpot|lucky draw|claim your (?:reward|gift|prize)|free (?:iphone|gift|recharge))\b/i,
    title: 'Promises a prize or reward you did not expect',
    explanation: 'You cannot win a contest you never entered. Prize messages are bait.',
  },
  {
    id: 'unusualPayment',
    weight: 25,
    pattern:
      /\b(gift ?cards?|bitcoin|crypto(?:currency)?|usdt|wire transfer|western union|processing fee|registration fee|advance fee|send money|pay (?:a )?(?:small )?fee)\b/i,
    title: 'Asks for payment in a hard-to-trace way',
    explanation:
      'Gift cards, crypto and upfront "fees" cannot be reversed, which is why scammers ask for them.',
  },
  {
    id: 'kycUpdate',
    weight: 20,
    pattern:
      /\b(kyc|update your (?:pan|aadhaar|details|account)|verify your (?:account|identity))\b/i,
    title: 'Asks you to update KYC or verify your account',
    explanation: 'Fake KYC and verification requests are a leading way to steal banking details.',
  },
  {
    id: 'remoteAccess',
    weight: 30,
    pattern: /\b(anydesk|teamviewer|quicksupport|rustdesk|screen ?share|remote access)\b/i,
    title: 'Asks you to install a remote-access app',
    explanation:
      'Remote-access apps let a stranger control your phone or computer and empty your accounts.',
  },
  {
    id: 'jobOffer',
    weight: 20,
    pattern:
      /\b(work from home|part[- ]time job|daily income|like (?:youtube )?videos? and earn|task[- ]based|earn (?:rs\.?|₹|\$)\s?\d[\d,]*)\b/i,
    title: 'Offers easy money or a too-good-to-be-true job',
    explanation: 'Real jobs do not pay you to like videos or charge you a fee to start.',
  },
  {
    id: 'secrecy',
    weight: 15,
    pattern:
      /\b(don'?t tell anyone|keep (?:this|it) (?:confidential|secret)|do not share this with)\b/i,
    title: 'Asks you to keep it secret',
    explanation: 'Scammers isolate victims so friends or family cannot warn them.',
  },
  {
    id: 'genericGreeting',
    weight: 5,
    pattern: /\bdear (?:customer|user|sir\/madam|account holder|valued customer)\b/i,
    title: 'Uses a generic greeting instead of your name',
    explanation: 'Organisations you have an account with usually address you by name.',
  },
];

/** Returns the sentence around a match, so users can see exactly what was flagged. */
function extractSnippet(text, index, matchLength) {
  const start = Math.max(0, text.lastIndexOf('\n', index) + 1, index - 60);
  const lineEnd = text.indexOf('\n', index + matchLength);
  const end = Math.min(lineEnd === -1 ? text.length : lineEnd, index + matchLength + 60);
  return truncate(text.slice(start, end).trim(), MAX_EVIDENCE_LENGTH);
}

function findTextFlags(text) {
  return TEXT_RULES.flatMap(({ id, weight, pattern, title, explanation }) => {
    const match = pattern.exec(text);
    if (!match) return [];
    return [
      {
        id,
        weight,
        title,
        explanation,
        evidence: extractSnippet(text, match.index, match[0].length),
      },
    ];
  });
}

/** Reads a single email header such as "From" or "Reply-To". */
function readHeader(email, header) {
  const match = new RegExp(`^${header}:\\s*(.+)$`, 'im').exec(email);
  if (!match) return null;
  const value = match[1].trim();
  const address = /<([^>]+)>/.exec(value)?.[1] ?? value;
  const domain = address
    .split('@')[1]
    ?.toLowerCase()
    .replace(/[^a-z0-9.-]/g, '');
  return domain ? { value, displayName: value.split('<')[0], domain } : null;
}

function findEmailHeaderFlags(email) {
  const from = readHeader(email, 'From');
  if (!from) return [];

  const flags = [];
  const brand = findImpersonatedBrand(`${from.displayName.replace(/\W/g, '')}.${from.domain}`);
  if (brand) {
    flags.push({
      id: 'senderMismatch',
      weight: 35,
      title: `Sender claims to be ${brand} but uses another domain`,
      evidence: truncate(from.value, MAX_EVIDENCE_LENGTH),
      explanation: `The display name says ${brand}, but the email address does not belong to ${brand}.`,
    });
  }

  const replyTo = readHeader(email, 'Reply-To');
  if (replyTo && getRegistrableDomain(replyTo.domain) !== getRegistrableDomain(from.domain)) {
    flags.push({
      id: 'replyToMismatch',
      weight: 15,
      title: 'Replies go to a different address than the sender',
      evidence: truncate(replyTo.value, MAX_EVIDENCE_LENGTH),
      explanation: 'A different Reply-To address can route your answer straight to a scammer.',
    });
  }
  return flags;
}

/** Keeps the first finding for each id, so one rule is not counted twice. */
function uniqueById(flags) {
  return [...new Map(flags.map((flag) => [flag.id, flag])).values()];
}

/**
 * Rule-based scan that works without the AI. Every finding quotes the exact
 * text or link that triggered it.
 *
 * @param {{ kind: string, content: string }} input
 * @returns {{ flags: Array<object>, urls: string[], score: number }}
 */
export function analyzeHeuristics({ kind, content }) {
  const isUrlCheck = URL_KINDS.includes(kind);
  const urls = isUrlCheck ? [normalizeUrl(content)].filter(Boolean) : extractUrls(content);

  const flags = uniqueById([
    ...(isUrlCheck ? [] : findTextFlags(content)),
    ...(kind === 'email' ? findEmailHeaderFlags(content) : []),
    ...urls.flatMap(inspectUrl),
  ]);

  const score = Math.min(
    100,
    flags.reduce((total, flag) => total + flag.weight, 0),
  );
  return { flags, urls: urls.map((url) => url.href), score };
}
