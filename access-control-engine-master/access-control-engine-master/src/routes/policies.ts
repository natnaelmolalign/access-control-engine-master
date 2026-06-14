import { Router } from 'express';
import { PolicyService } from '../services/PolicyService';
import { tenantIsolation } from '../middleware/tenantIsolation';
import { requireJsonBody } from '../middleware/validator';

const router = Router();
const policies = new PolicyService();

router.get('/', tenantIsolation, async (req, res, next) => {
  try {
    const tenantId = (req as typeof req & { tenantId: string }).tenantId;
    res.json(await policies.listActive(tenantId));
  } catch (err) {
    next(err);
  }
});

router.post('/', tenantIsolation, requireJsonBody(['name', 'effect', 'permissionAction', 'permissionResourceType']), async (req, res, next) => {
  try {
    const tenantId = (req as typeof req & { tenantId: string }).tenantId;
    const created = await policies.create({
      tenantId,
      name: req.body.name,
      effect: req.body.effect,
      permissionAction: req.body.permissionAction,
      permissionResourceType: req.body.permissionResourceType,
      conditions: req.body.conditions,
      startsAt: req.body.startsAt ? new Date(req.body.startsAt) : null,
      endsAt: req.body.endsAt ? new Date(req.body.endsAt) : null,
    });
    res.status(201).json(created);
  } catch (err) {
    next(err);
  }
});

export default router;
