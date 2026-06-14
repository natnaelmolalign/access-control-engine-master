import { Router } from 'express';
import { PermissionService } from '../services/PermissionService';
import { tenantIsolation } from '../middleware/tenantIsolation';
import { requireJsonBody } from '../middleware/validator';

const router = Router();
const permissions = new PermissionService();

router.post('/define', tenantIsolation, requireJsonBody(['action', 'resourceType']), async (req, res, next) => {
  try {
    const tenantId = (req as typeof req & { tenantId: string }).tenantId;
    const created = await permissions.define({
      tenantId,
      action: req.body.action,
      resourceType: req.body.resourceType,
    });
    res.status(201).json(created);
  } catch (err) {
    next(err);
  }
});

export default router;
