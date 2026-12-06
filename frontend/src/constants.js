/** The four checks offered on the Home tab, in the order they appear. */
export const CHECK_TYPES = Object.freeze([
  {
    id: 'email',
    label: 'Email analysis',
    description: 'Paste a suspicious email, including the From line if you can.',
    inputLabel: 'Email content',
    placeholder: 'From: "Bank Support" <alerts@secure-bank.top>\nSubject: Your account is locked…',
    multiline: true,
    allowsFile: true,
    sample:
      'From: "SBI Alerts" <noreply@sbi-secure-kyc.top>\nReply-To: verify.sbi@gmail.com\nSubject: Final notice: account suspended\n\nDear customer, your account will be suspended within 24 hours because your KYC is incomplete. Update your details at http://sbi-secure-kyc.top/verify and enter the OTP you receive to confirm.',
  },
  {
    id: 'link',
    label: 'Link scanning',
    description: 'Check a link someone sent you before you open it.',
    inputLabel: 'Link',
    placeholder: 'bit.ly/claim-your-reward',
    multiline: false,
    allowsFile: false,
    sample: 'http://amaz0n-rewards.xyz/claim?id=88231',
  },
  {
    id: 'website',
    label: 'Website check',
    description: 'Find out whether a shop or site looks trustworthy.',
    inputLabel: 'Website address',
    placeholder: 'www.example-shop.com',
    multiline: false,
    allowsFile: false,
    sample: 'paypal-account-verify.support',
  },
  {
    id: 'message',
    label: 'Message review',
    description: 'Paste an SMS, WhatsApp or social media message.',
    inputLabel: 'Message',
    placeholder: 'Congratulations! You have won…',
    multiline: true,
    allowsFile: true,
    sample:
      'Congratulations! You have won ₹25,00,000 in the KBC lucky draw. To claim your prize, pay a small processing fee of ₹4,999 via gift card and share your details. Keep this confidential.',
  },
]);

export const KIND_LABELS = Object.freeze({
  email: 'Email',
  message: 'Message',
  website: 'Website',
  link: 'Link',
  assistant: 'AI Assistant',
});

export const RISK_LEVELS = Object.freeze({
  safe: { label: 'Looks safe', description: 'No clear warning signs.' },
  suspicious: { label: 'Suspicious', description: 'Some warning signs. Verify before acting.' },
  dangerous: { label: 'Dangerous', description: 'Strong signs of a scam.' },
});

export const THREAT_LABELS = Object.freeze({
  phishing: 'Phishing',
  impersonation: 'Impersonation',
  fake_offer: 'Fake offer',
  financial_fraud: 'Financial fraud',
  malware: 'Malware',
  social_engineering: 'Social engineering',
  tech_support: 'Tech-support scam',
  none: 'No threat detected',
});

export const LIMITS = Object.freeze({
  contentMaxLength: 10_000,
  chatMessageMaxLength: 2_000,
  textFileMaxBytes: 100 * 1024,
  photoSourceMaxBytes: 5 * 1024 * 1024,
  historyPageSize: 20,
});

export const SUGGESTED_QUESTIONS = Object.freeze([
  'How can I tell if an email is phishing?',
  'Someone asked for my OTP on a call. What should I do?',
  'Is it safe to pay a fee to get a job offer?',
  'How do I protect my parents from WhatsApp scams?',
]);

export const EMPOWER_LINE =
  'Every scam you spot and share is one less trap for someone you love. Stay curious, stay careful, and look out for each other.';
