import { Router } from 'express';
import { getDb } from '../config/database';
import { getContainer } from '../container/AppContainer';
import { mapConstraint } from '../repositories/mappers';
import { tenantIsolation } from '../middleware/tenantIsolation';
import { requireJsonBody } from '../middleware/validator';

const router = Router();

router.get('/', tenantIsolation, async (req, res, next) => {
  try {
    const tenantId = (req as typeof req & { tenantId: string }).tenantId;
    const list = await getContainer().advanced.listConstraints(tenantId);
    res.json(list);
  } catch (err) {
    next(err);
  }
});

router.post(
  '/',
  tenantIsolation,
  requireJsonBody(['constraintType', 'config']),
  async (req, res, next) => {
    try {
      const tenantId = (req as typeof req & { tenantId: string }).tenantId;
      const [row] = await getDb()('tenant_constraints')
        .insert({
          tenant_id: tenantId,
          constraint_type: req.body.constraintType,
          config: JSON.stringify(req.body.config),
        })
        .returning('*');
      res.status(201).json(mapConstraint(row));
    } catch (err) {
      next(err);
    }
  }
);

export default router;
