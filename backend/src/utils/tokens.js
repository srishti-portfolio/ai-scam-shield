import jwt from 'jsonwebtoken';

const ISSUER = 'ai-scam-shield';
const ALGORITHM = 'HS256';

/**
 * Issues and verifies session tokens. The token carries the user's
 * `tokenVersion`; bumping it (e.g. on password change) revokes old tokens.
 *
 * @param {{ secret: string, expiresIn: string }} options
 */
export function createTokenService({ secret, expiresIn }) {
  return {
    /** @param {{ id: string, tokenVersion: number }} user */
    sign(user) {
      return jwt.sign({ tv: user.tokenVersion }, secret, {
        subject: user.id,
        expiresIn,
        issuer: ISSUER,
        algorithm: ALGORITHM,
      });
    },

    /**
     * @param {string} token
     * @returns {{ userId: string, tokenVersion: number } | null} null when invalid or expired
     */
    verify(token) {
      try {
        const payload = jwt.verify(token, secret, { issuer: ISSUER, algorithms: [ALGORITHM] });
        return { userId: payload.sub, tokenVersion: payload.tv };
      } catch {
        return null;
      }
    },
  };
}
