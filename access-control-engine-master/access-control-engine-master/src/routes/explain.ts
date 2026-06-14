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

      const result = getContainer().evaluationEngine.evaluateWithTrace(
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

      res.json(result);
    } catch (err) {
      next(err);
    }
  }
);

export default router;
