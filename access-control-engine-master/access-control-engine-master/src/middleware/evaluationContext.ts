import type { NextFunction, Request, Response } from 'express';
import { getContainer } from '../container/AppContainer';
import type { EvaluationContext } from '../services/EvaluationEngine';

export async function loadEvaluationContext(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const tenantId = (req as Request & { tenantId?: string }).tenantId;
    const userId = (req as Request & { userId?: string }).userId;
    if (!tenantId || !userId) {
      res.status(400).json({ error: 'Tenant and user required' });
      return;
    }

    const resourceId = typeof req.body?.resourceId === 'string' ? req.body.resourceId : null;
    const snapshotId = typeof req.query?.snapshotId === 'string' ? req.query.snapshotId : undefined;
    const asOf = typeof req.query?.asOf === 'string' ? new Date(req.query.asOf) : undefined;
    const impersonator = req.header('x-impersonator-id') ?? undefined;

    const ctx = await getContainer().contextLoader.load(tenantId, userId, resourceId, {
      snapshotId,
      asOf,
      impersonatorUserId: impersonator,
    });

    (req as Request & { evaluationContext: EvaluationContext }).evaluationContext = ctx;
    next();
  } catch (err) {
    next(err);
  }
}
