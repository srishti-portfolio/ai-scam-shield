/**
 * An error that carries an HTTP status and a message that is safe to show
 * to the user. Anything that is not an HttpError is treated as a 500.
 */
export class HttpError extends Error {
  /**
   * @param {number} status
   * @param {string} message - user-facing message
   * @param {unknown} [details] - optional structured details (e.g. field errors)
   */
  constructor(status, message, details) {
    super(message);
    this.name = 'HttpError';
    this.status = status;
    this.details = details;
  }

  static badRequest(message, details) {
    return new HttpError(400, message, details);
  }

  static unauthorized(message = 'Please sign in to continue.') {
    return new HttpError(401, message);
  }

  static notFound(message = 'Not found.') {
    return new HttpError(404, message);
  }

  static conflict(message) {
    return new HttpError(409, message);
  }

  static serviceUnavailable(message) {
    return new HttpError(503, message);
  }
}
