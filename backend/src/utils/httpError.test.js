import { describe, expect, it } from 'vitest';
import { HttpError } from './httpError.js';

describe('HttpError', () => {
  it('keeps status, message and details', () => {
    const error = new HttpError(422, 'Bad input', [{ field: 'name' }]);
    expect(error).toBeInstanceOf(Error);
    expect(error).toMatchObject({
      name: 'HttpError',
      status: 422,
      message: 'Bad input',
      details: [{ field: 'name' }],
    });
  });

  it.each([
    ['badRequest', 400],
    ['unauthorized', 401],
    ['notFound', 404],
    ['conflict', 409],
    ['serviceUnavailable', 503],
  ])('%s() creates a %i error', (factory, status) => {
    expect(HttpError[factory]('message').status).toBe(status);
  });

  it('has friendly default messages', () => {
    expect(HttpError.unauthorized().message).toBe('Please sign in to continue.');
    expect(HttpError.notFound().message).toBe('Not found.');
  });
});
