import type { NextFunction, Request, Response } from 'express';
import type { z } from 'zod';
import { badRequestError } from '../utils/httpError';

function formatZodIssues(error: z.ZodError): string[] {
  return error.issues.map(
    (issue) => `${issue.path.join('.') || 'input'}: ${issue.message}`,
  );
}

/** Express middleware validating `req.query` against a Zod schema into `res.locals.validatedQuery`. */
export function validateQuery<T>(schema: z.ZodType<T>, errorMessage: string) {
  return (req: Request, res: Response, next: NextFunction): void => {
    const parsed = schema.safeParse(req.query);
    if (!parsed.success) {
      next(badRequestError(errorMessage, formatZodIssues(parsed.error)));
      return;
    }
    res.locals.validatedQuery = parsed.data;
    next();
  };
}

/** Express middleware validating `req.body` against a Zod schema into `res.locals.validatedBody`. */
export function validateBody<T>(schema: z.ZodType<T>, errorMessage: string) {
  return (req: Request, res: Response, next: NextFunction): void => {
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) {
      next(badRequestError(errorMessage, formatZodIssues(parsed.error)));
      return;
    }
    res.locals.validatedBody = parsed.data;
    next();
  };
}

/** Wraps an async Express controller handler and forwards rejections to `next`. */
export function wrapAsync(
  fn: (req: Request, res: Response, next: NextFunction) => Promise<void>,
) {
  return (req: Request, res: Response, next: NextFunction): void => {
    void fn(req, res, next).catch(next);
  };
}
