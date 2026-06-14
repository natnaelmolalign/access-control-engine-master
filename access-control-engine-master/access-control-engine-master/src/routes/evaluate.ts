import { Router } from 'express';
import { getContainer } from '../container/AppContainer';
import { requireUser } from '../middleware/auth';
import { loadEvaluationContext } from '../middleware/evaluationContext';
import { tenantIsolation } from '../middleware/tenantIsolation';
import { requireJsonBody } from '../middleware/validator';
import type { EvaluationContext } from '../services/EvaluationEngine';

const router = Router();

router.post(
  '/',
  tenantIsolation,
  requireUser,
  requireJsonBody(['action', 'resourceType']),
  loadEvaluationContext,
  async (req, res, next) => {
    try {
      const tenantId = (req as typeof req & { tenantId: string }).tenantId;
      const userId = (req as typeof req & { userId: string }).userId;
      const ctx = (req as typeof req & { evaluationContext: EvaluationContext }).evaluationContext;
      const c = getContainer();

      const result = c.evaluationEngine.evaluate(
        {
          tenantId,
          userId,
          action: req.body.action,
          resourceType: req.body.resourceType,
          resourceId: req.body.resourceId ?? null,
          context: req.body.context,
        },
        ctx
      );

      await c.audit.logAccessDecision(tenantId, userId, req.body.action, req.body.resourceId ?? null, result);
      res.json(result);
    } catch (err) {
      next(err);
    }
  }
);

router.post(
  '/batch',
  tenantIsolation,
  requireUser,
  loadEvaluationContext,
  async (req, res, next) => {
    try {
      const tenantId = (req as typeof req & { tenantId: string }).tenantId;
      const userId = (req as typeof req & { userId: string }).userId;
      const ctx = (req as typeof req & { evaluationContext: EvaluationContext }).evaluationContext;
      const items = req.body?.items;
      if (!Array.isArray(items)) {
        res.status(400).json({ error: 'items array required' });
        return;
      }
      const c = getContainer();
      const results = await c.batchEvaluation.evaluate(
        { tenantId, userId, context: req.body.context },
        ctx,
        items
      );
      res.json({ results });
    } catch (err) {
      next(err);
    }
  }
);

export default router;
