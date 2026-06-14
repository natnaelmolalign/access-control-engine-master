import type { NextFunction, Request, Response } from 'express';

export function tenantIsolation(req: Request, res: Response, next: NextFunction): void {
  const headerTenant = req.header('x-tenant-id');
  const bodyTenant =
    typeof req.body === 'object' && req.body !== null
      ? (req.body as { tenantId?: string }).tenantId
      : undefined;

  if (!headerTenant) {
    res.status(400).json({ error: 'x-tenant-id header is required' });
    return;
  }

  if (bodyTenant && bodyTenant !== headerTenant) {
    res.status(403).json({ error: 'Tenant mismatch between header and body' });
    return;
  }

  (req as Request & { tenantId: string }).tenantId = headerTenant;
  next();
}
