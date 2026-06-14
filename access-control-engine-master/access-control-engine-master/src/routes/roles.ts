import { Router } from 'express';
import { getContainer } from '../container/AppContainer';
import { tenantIsolation } from '../middleware/tenantIsolation';
import { requireJsonBody } from '../middleware/validator';

const router = Router();

router.get('/', tenantIsolation, async (req, res, next) => {
  try {
    const tenantId = (req as typeof req & { tenantId: string }).tenantId;
    res.json(await getContainer().roleService.listByTenant(tenantId));
  } catch (err) {
    next(err);
  }
});

router.post('/', tenantIsolation, requireJsonBody(['name']), async (req, res, next) => {
  try {
    const tenantId = (req as typeof req & { tenantId: string }).tenantId;
    const created = await getContainer().roleService.create({
      tenantId,
      name: req.body.name,
      parentRoleId: req.body.parentRoleId ?? null,
      priority: req.body.priority,
    });
    res.status(201).json(created);
  } catch (err) {
    next(err);
  }
});

export default router;
