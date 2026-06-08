import type { Request, Response, NextFunction } from 'express';
import { AppError } from '../errors.js';

export default function errorHandler(
  err: unknown,
  _req: Request,
  res: Response,
  // next must be declared for Express to recognise this as a 4-arg error handler
  _next: NextFunction,
): void {
  if (err instanceof AppError) {
    res.status(err.statusCode).json({ error: err.message });
    return;
  }

  // Postgres constraint violations
  if (isPostgresError(err)) {
    if (err.code === '23503') {
      res.status(400).json({ error: 'Referenced resource does not exist' });
      return;
    }
    if (err.code === '22P02') {
      res.status(400).json({ error: 'Invalid UUID format' });
      return;
    }
  }

  console.error(err);
  res.status(500).json({ error: 'Internal server error' });
}

function isPostgresError(err: unknown): err is { code: string } {
  return typeof err === 'object' && err !== null && 'code' in err;
}
