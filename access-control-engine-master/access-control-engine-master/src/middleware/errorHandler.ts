import type { NextFunction, Request, Response } from 'express';

export function errorHandler(
  err: Error,
  _req: Request,
  res: Response,
  _next: NextFunction
): void {
  const status = err.message.includes('not found') ? 404 : 400;
  res.status(status).json({ error: err.message });
}
