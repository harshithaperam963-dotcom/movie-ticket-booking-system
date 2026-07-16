import { Request, Response, NextFunction } from 'express';
import { ZodSchema, ZodError } from 'zod';
import { ApiResponse } from '../utils/ApiResponse';

/**
 * Creates an Express middleware that validates `req.body` (and optionally
 * `req.params` / `req.query`) against a Zod schema.
 *
 * Usage:
 *   router.post('/', validate(schema), controller)
 */
export const validate =
  (schema: ZodSchema, source: 'body' | 'query' | 'params' = 'body') =>
  (req: Request, res: Response, next: NextFunction) => {
    try {
      const parsed = schema.parse(req[source]);
      // Replace with the parsed (and possibly transformed) value
      req[source] = parsed;
      return next();
    } catch (err: any) {
      if (err instanceof ZodError) {
        const formatted = err.errors.map((e) => ({
          path: e.path.join('.'),
          message: e.message,
        }));
        return ApiResponse.badRequest(res, 'Validation failed', formatted);
      }
      return ApiResponse.badRequest(res, 'Invalid input');
    }
  };

export default validate;
