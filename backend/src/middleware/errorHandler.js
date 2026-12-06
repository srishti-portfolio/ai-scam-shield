import { HttpError } from '../utils/httpError.js';

const GENERIC_MESSAGE = 'Something went wrong on our side. Please try again.';

/** Errors raised by express.json() for bad request bodies. */
const BODY_PARSER_ERRORS = {
  'entity.too.large': { status: 413, message: 'The request is too large.' },
  'entity.parse.failed': { status: 400, message: 'The request body is not valid JSON.' },
};

export function notFoundHandler(_req, res) {
  res.status(404).json({ error: { message: 'Route not found.' } });
}

/**
 * Sends every error as `{ error: { message, details? } }`. Unexpected errors
 * are logged but never leak stack traces or internals to the client.
 *
 * @param {{ logger?: Pick<Console, 'error'> }} [options]
 */
export function createErrorHandler({ logger = console } = {}) {
  // Express recognises error handlers by their four parameters.
  return function errorHandler(error, _req, res, _next) {
    if (error instanceof HttpError) {
      const body = { message: error.message, ...(error.details && { details: error.details }) };
      return res.status(error.status).json({ error: body });
    }

    const parserError = BODY_PARSER_ERRORS[error.type];
    if (parserError) {
      return res.status(parserError.status).json({ error: { message: parserError.message } });
    }

    logger.error(error);
    return res.status(500).json({ error: { message: GENERIC_MESSAGE } });
  };
}
