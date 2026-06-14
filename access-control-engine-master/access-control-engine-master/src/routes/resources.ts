import { Router } from 'express';
import { ResourceService } from '../services/ResourceService';
import { tenantIsolation } from '../middleware/tenantIsolation';
import { requireJsonBody } from '../middleware/validator';

const router = Router();
const resources = new ResourceService();

router.post('/', tenantIsolation, requireJsonBody(['resourceType', 'externalId']), async (req, res, next) => {
  try {
    const tenantId = (req as typeof req & { tenantId: string }).tenantId;
    const created = await resources.create({
      tenantId,
      resourceType: req.body.resourceType,
      externalId: req.body.externalId,
    });
    res.status(201).json(created);
  } catch (err) {
    next(err);
  }
});

export default router;
