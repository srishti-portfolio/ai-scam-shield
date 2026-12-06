import { describe, expect, it, vi } from 'vitest';
import { silentLogger } from '../../test/fakes.js';
import { HttpError } from '../utils/httpError.js';
import { createErrorHandler, notFoundHandler } from './errorHandler.js';

function createResponse() {
  const res = {};
  res.status = vi.fn(() => res);
  res.json = vi.fn(() => res);
  return res;
}

const handle = (error) => {
  const res = createResponse();
  createErrorHandler({ logger: silentLogger })(error, {}, res, vi.fn());
  return res;
};

describe('createErrorHandler', () => {
  it('sends HttpErrors with their status, message and details', () => {
    const res = handle(HttpError.badRequest('Bad', [{ field: 'x' }]));
    expect(res.status).toHaveBeenCalledWith(400);
    expect(res.json).toHaveBeenCalledWith({ error: { message: 'Bad', details: [{ field: 'x' }] } });
  });

  it('omits details when there are none', () => {
    expect(handle(HttpError.notFound('Gone')).json).toHaveBeenCalledWith({
      error: { message: 'Gone' },
    });
  });

  it.each([
    ['entity.too.large', 413],
    ['entity.parse.failed', 400],
  ])('maps body parser error %s to %i', (type, status) => {
    expect(handle(Object.assign(new Error('x'), { type })).status).toHaveBeenCalledWith(status);
  });

  it('hides unexpected errors behind a generic 500 and logs them', () => {
    const error = new Error('password=hunter2 in stack');
    const res = handle(error);
    expect(res.status).toHaveBeenCalledWith(500);
    expect(JSON.stringify(res.json.mock.calls[0][0])).not.toContain('hunter2');
    expect(silentLogger.error).toHaveBeenCalledWith(error);
  });
});

describe('notFoundHandler', () => {
  it('responds with a 404 JSON error', () => {
    const res = createResponse();
    notFoundHandler({}, res);
    expect(res.status).toHaveBeenCalledWith(404);
    expect(res.json).toHaveBeenCalledWith({ error: { message: 'Route not found.' } });
  });
});
