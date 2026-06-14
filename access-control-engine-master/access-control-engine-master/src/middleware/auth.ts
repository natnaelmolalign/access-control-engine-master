import type { NextFunction, Request, Response } from 'express';

export function requireUser(req: Request, res: Response, next: NextFunction): void {
  const userId = req.header('x-user-id');
  if (!userId) {
    res.status(401).json({ error: 'x-user-id header is required' });
    return;
  }
  (req as Request & { userId: string }).userId = userId;
  next();
}
