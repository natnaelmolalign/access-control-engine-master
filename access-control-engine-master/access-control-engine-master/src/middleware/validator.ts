import type { NextFunction, Request, Response } from 'express';

export function requireJsonBody(fields: string[]) {
  return (req: Request, res: Response, next: NextFunction): void => {
    for (const field of fields) {
      if (!(field in (req.body as object))) {
        res.status(400).json({ error: `Missing required field: ${field}` });
        return;
      }
    }
    next();
  };
}
