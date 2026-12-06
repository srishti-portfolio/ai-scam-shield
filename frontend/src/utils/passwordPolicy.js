/**
 * Same rules the server enforces, shown to the user as a live checklist.
 */
export const PASSWORD_RULES = Object.freeze([
  { id: 'length', label: 'At least 8 characters', test: (value) => value.length >= 8 },
  { id: 'uppercase', label: 'One uppercase letter', test: (value) => /[A-Z]/.test(value) },
  { id: 'lowercase', label: 'One lowercase letter', test: (value) => /[a-z]/.test(value) },
  { id: 'number', label: 'One number', test: (value) => /\d/.test(value) },
  { id: 'special', label: 'One special character', test: (value) => /[^A-Za-z0-9]/.test(value) },
]);

/**
 * @param {string} password
 * @returns {Array<{ id: string, label: string, met: boolean }>}
 */
export function checkPassword(password) {
  return PASSWORD_RULES.map(({ id, label, test }) => ({ id, label, met: test(password) }));
}

/** @param {string} password */
export function isStrongPassword(password) {
  return PASSWORD_RULES.every((rule) => rule.test(password));
}
