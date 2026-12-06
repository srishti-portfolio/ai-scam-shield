/**
 * Password rules shared by signup and password change. The frontend keeps an
 * identical list so users see the same checklist the server enforces.
 */
export const PASSWORD_RULES = Object.freeze([
  { id: 'length', label: 'At least 8 characters', test: (value) => value.length >= 8 },
  { id: 'uppercase', label: 'One uppercase letter', test: (value) => /[A-Z]/.test(value) },
  { id: 'lowercase', label: 'One lowercase letter', test: (value) => /[a-z]/.test(value) },
  { id: 'number', label: 'One number', test: (value) => /\d/.test(value) },
  { id: 'special', label: 'One special character', test: (value) => /[^A-Za-z0-9]/.test(value) },
]);

export const PASSWORD_REQUIREMENTS_MESSAGE =
  'Password must be at least 8 characters and include an uppercase letter, a lowercase letter, a number and a special character.';

/**
 * @param {string} password
 * @returns {string[]} ids of the rules the password does not meet
 */
export function getFailedPasswordRules(password) {
  return PASSWORD_RULES.filter((rule) => !rule.test(password)).map((rule) => rule.id);
}

/** @param {string} password */
export function isStrongPassword(password) {
  return getFailedPasswordRules(password).length === 0;
}
