import { RISK_LEVELS } from '../constants.js';

/** Always added when content looks risky, so every report ends with a next step. */
export const REPORTING_STEP =
  'If you already clicked, paid or shared details, call your bank right away and report it at cybercrime.gov.in or on the 1930 helpline (India), or to your local cybercrime authority.';

const PREVENTION_TIPS = {
  phishing: [
    'Do not click the link or open any attachment.',
    'Never share an OTP, PIN or password, even with someone who says they are from your bank.',
    'Go to the official website or app by typing the address yourself.',
  ],
  impersonation: [
    'Contact the company or person through a number or website you already know is real.',
    'Check the exact sender address or domain, letter by letter.',
    'Do not trust a message just because it uses a familiar logo or name.',
  ],
  fake_offer: [
    'Ignore prizes, jobs or deals you did not apply for.',
    'Never pay a fee to receive a prize, loan or job.',
    'Search the offer online with the word "scam" before responding.',
  ],
  financial_fraud: [
    'Do not send money, gift cards or crypto to someone you have not met in person.',
    'Remember that real payments never require your UPI PIN to receive money.',
    'Talk to a trusted friend or family member before making any payment.',
  ],
  malware: [
    'Do not download files or apps from this link.',
    'Only install apps from the official Play Store or App Store.',
    'Run a security scan if you already opened the file.',
  ],
  social_engineering: [
    'Pause before acting: real organisations give you time to check.',
    'Verify the story with the person or company through another channel.',
    'Do not let anyone pressure you into secrecy.',
  ],
  tech_support: [
    'Never install AnyDesk, TeamViewer or similar apps because a caller asked.',
    'Hang up and contact the company through its official website.',
    'Real tech support will never ask you to log in to your bank while they watch.',
  ],
  none: [
    'This looks safe, but still verify any unexpected request for money or personal details.',
    'Keep your phone, browser and apps up to date.',
  ],
};

/** Shareable tips, several per threat so each check can show a fresh one. */
const EMPOWER_TIPS = {
  phishing: [
    'An OTP is like the key to your house: never hand it to anyone, whoever they claim to be.',
    'Banks never ask for your PIN, OTP or password by SMS, email or phone. Tell someone today.',
    'Hover over or long-press a link before opening it. The real address is what counts.',
  ],
  impersonation: [
    'When a message claims to be from someone you know, call them back on a number you trust.',
    'A familiar logo costs a scammer nothing to copy. Check the sender’s address letter by letter.',
    'Agree on a family code word for emergencies, so a fake “it’s me, I need money” call fails.',
  ],
  fake_offer: [
    'If you did not enter, you did not win. Share this rule with friends and family.',
    'Real jobs pay you. Anyone asking for a registration or training fee is selling a scam.',
    'If a deal looks too good to be true, search its name with the word “scam” first.',
  ],
  financial_fraud: [
    'Money sent by gift card, crypto or wire transfer is almost impossible to get back. Pause first.',
    'You never need to enter your UPI PIN to receive money. Teach this to older relatives.',
    'Before any urgent payment, talk to one person you trust. Scammers hate a second opinion.',
  ],
  malware: [
    'Only download from official app stores, and teach others to do the same.',
    'An unexpected .apk, .exe or .zip file is a red flag, even when it comes from a friend.',
    'Turn on automatic updates: most attacks use holes that were already fixed.',
  ],
  social_engineering: [
    'Urgency is a scammer’s favourite tool. Slowing down is your best defence.',
    'A request to keep something secret from your family is a warning sign, not a favour.',
    'It is always fine to say “I will call you back” and check the story yourself.',
  ],
  tech_support: [
    'No real company calls you out of the blue to fix your computer.',
    'Pop-ups that say your device is infected and show a phone number are always fake.',
    'Never let a stranger control your screen while your banking app is open.',
  ],
  none: [
    'Staying curious and checking before you click keeps you, and everyone you help, safer.',
    'Use a different password for every important account, and switch on two-step verification.',
    'Show a friend how to check a link here. One quick check can save someone’s savings.',
  ],
};

/** Advice that fits any check, mixed in so tips keep changing. */
const GENERAL_EMPOWER_TIPS = [
  'Report scam numbers and messages at cybercrime.gov.in or call 1930 (India). It protects others.',
  'Talk about scams openly at home. People who have heard of a trick are far less likely to fall for it.',
  'Your bank, the police and government offices will never threaten you over a phone call.',
];

/** Which threat each rule-based finding points to. */
const FLAG_THREATS = {
  safeBrowsing: 'malware',
  credentialRequest: 'phishing',
  kycUpdate: 'phishing',
  brandLookalike: 'impersonation',
  senderMismatch: 'impersonation',
  prize: 'fake_offer',
  jobOffer: 'fake_offer',
  unusualPayment: 'financial_fraud',
  remoteAccess: 'tech_support',
  urgency: 'social_engineering',
  threat: 'social_engineering',
  secrecy: 'social_engineering',
};

/**
 * Picks the most likely threat type from rule-based findings, used when the
 * AI is unavailable.
 *
 * @param {Array<{ id: string, weight: number }>} flags
 * @returns {string}
 */
export function inferThreatType(flags) {
  const ranked = [...flags].sort((a, b) => b.weight - a.weight);
  const match = ranked.find((flag) => FLAG_THREATS[flag.id]);
  if (match) return FLAG_THREATS[match.id];
  return flags.length > 0 ? 'phishing' : 'none';
}

/** @param {string} threatType */
export function getPreventionTips(threatType) {
  return PREVENTION_TIPS[threatType] ?? PREVENTION_TIPS.none;
}

/**
 * Every shareable tip that suits a threat type, specific ones first.
 *
 * @param {string} threatType
 * @returns {string[]}
 */
export function getEmpowerTips(threatType) {
  return [...(EMPOWER_TIPS[threatType] ?? EMPOWER_TIPS.none), ...GENERAL_EMPOWER_TIPS];
}

/** @param {string} threatType */
export function getEmpowerTip(threatType) {
  return getEmpowerTips(threatType)[0];
}

/**
 * Picks a tip the user has not seen in their recent checks, so the Empower
 * section shows something new each time. The AI's own tip wins when fresh.
 *
 * @param {{ preferred?: string, threatType: string, recentTips?: string[], random?: () => number }} options
 * @returns {string}
 */
export function chooseEmpowerTip({ preferred, threatType, recentTips = [], random = Math.random }) {
  const seen = new Set(recentTips);
  if (preferred && !seen.has(preferred)) return preferred;

  const pool = getEmpowerTips(threatType);
  const fresh = pool.filter((tip) => !seen.has(tip));
  const choices = fresh.length > 0 ? fresh : pool;
  return choices[Math.floor(random() * choices.length)];
}

/**
 * Adds the reporting step to risky results, without duplicating it.
 *
 * @param {string[]} steps
 * @param {string} level
 */
export function withReportingStep(steps, level) {
  if (level === RISK_LEVELS.SAFE || steps.includes(REPORTING_STEP)) return steps;
  return [...steps, REPORTING_STEP];
}
