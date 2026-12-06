import { HttpError } from '../utils/httpError.js';

const EXPIRED_MESSAGE = 'Your session has expired. Please sign in again.';

/**
 * Requires a valid Bearer token and loads the current user onto `req.user`.
 * Tokens issued before a password change are rejected (token version check).
 *
 * @param {{
 *   tokens: ReturnType<import('../utils/tokens.js').createTokenService>,
 *   users: ReturnType<import('../repositories/userRepository.js').createUserRepository>
 * }} deps
 */
export function createAuthenticate({ tokens, users }) {
  return async function authenticate(req, _res, next) {
    const [scheme, token] = (req.get('authorization') ?? '').split(' ');
    if (scheme !== 'Bearer' || !token) throw HttpError.unauthorized();

    const claims = tokens.verify(token);
    if (!claims) throw HttpError.unauthorized(EXPIRED_MESSAGE);

    const user = await users.findById(claims.userId);
    if (!user || user.tokenVersion !== claims.tokenVersion) {
      throw HttpError.unauthorized(EXPIRED_MESSAGE);
    }

    req.user = user;
    next();
  };
}
