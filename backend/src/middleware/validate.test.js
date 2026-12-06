import { describe, expect, it, vi } from 'vitest';
import { z } from 'zod';
import { HttpError } from '../utils/httpError.js';
import { validate } from './validate.js';

describe('validate', () => {
  it('stores parsed values on req.valid and calls next', () => {
    const middleware = validate({
      body: z.object({ name: z.string().trim() }),
      query: z.object({ page: z.coerce.number() }),
    });
    const req = { body: { name: '  Asha ' }, query: { page: '2' } };
    const next = vi.fn();

    middleware(req, {}, next);

    expect(req.valid).toEqual({ body: { name: 'Asha' }, query: { page: 2 } });
    expect(next).toHaveBeenCalledOnce();
  });

  it('throws a 400 with field-level details', () => {
    const middleware = validate({ body: z.object({ email: z.email('Bad email') }) });
    let error;
    try {
      middleware({ body: { email: 'nope' } }, {}, vi.fn());
    } catch (caught) {
      error = caught;
    }
    expect(error).toBeInstanceOf(HttpError);
    expect(error).toMatchObject({
      status: 400,
      message: 'Bad email',
      details: [{ field: 'email', message: 'Bad email' }],
    });
  });

  it('uses the request part as the field name for top-level errors', () => {
    const middleware = validate({ body: z.object({}).refine(() => false, 'Nothing to update.') });
    expect(() => middleware({ body: {} }, {}, vi.fn())).toThrow(
      expect.objectContaining({ details: [{ field: 'body', message: 'Nothing to update.' }] }),
    );
  });

  it('treats a missing body as an empty object', () => {
    const middleware = validate({ body: z.object({}) });
    const req = {};
    middleware(req, {}, vi.fn());
    expect(req.valid.body).toEqual({});
  });
});
