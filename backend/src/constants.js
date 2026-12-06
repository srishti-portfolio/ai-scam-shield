/** Types of content a user can submit for a scam check. */
export const CHECK_KINDS = Object.freeze(['email', 'message', 'website', 'link']);

/** Every kind of entry stored in a user's history. */
export const HISTORY_KINDS = Object.freeze([...CHECK_KINDS, 'assistant']);

/** Kinds whose content must be a single URL. */
export const URL_KINDS = Object.freeze(['website', 'link']);

/** Threat categories shared by the rule engine, the AI and the guidance library. */
export const THREAT_TYPES = Object.freeze([
  'phishing',
  'impersonation',
  'fake_offer',
  'financial_fraud',
  'malware',
  'social_engineering',
  'tech_support',
  'none',
]);

export const RISK_LEVELS = Object.freeze({
  SAFE: 'safe',
  SUSPICIOUS: 'suspicious',
  DANGEROUS: 'dangerous',
});

export const LIMITS = Object.freeze({
  contentMaxLength: 10_000,
  storedInputMaxLength: 4_000,
  chatMessageMaxLength: 2_000,
  chatHistoryMaxTurns: 10,
  nameMinLength: 2,
  nameMaxLength: 80,
  emailMaxLength: 254,
  passwordMaxBytes: 72,
  avatarMaxBytes: 200 * 1024,
  historyDefaultPageSize: 20,
  historyMaxPageSize: 50,
  /** How many of the user's latest Empower tips a new check avoids repeating. */
  recentTipsToAvoid: 5,
  conversationTitleMaxLength: 60,
  conversationListMaxSize: 50,
  conversationMessagesMax: 200,
});
