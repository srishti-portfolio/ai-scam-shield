import { HttpError } from '../utils/httpError.js';

const REQUEST_PARTS = ['body', 'query', 'params'];

/**
 * Validates request parts against zod schemas. Parsed (trimmed, coerced)
 * values are stored on `req.valid`, so handlers never touch raw input.
 *
 * @param {{ body?: import('zod').ZodTypeAny, query?: import('zod').ZodTypeAny, params?: import('zod').ZodTypeAny }} schemas
 */
export function validate(schemas) {
  return function validateRequest(req, _res, next) {
    req.valid = {};
    for (const part of REQUEST_PARTS) {
      if (!schemas[part]) continue;

      const result = schemas[part].safeParse(req[part] ?? {});
      if (!result.success) {
        const fields = result.error.issues.map((issue) => ({
          field: issue.path.join('.') || part,
          message: issue.message,
        }));
        throw HttpError.badRequest(fields[0].message, fields);
      }
      req.valid[part] = result.data;
    }
    next();
  };
}
