import { Router } from 'express';
import { getContainer } from '../container/AppContainer';
import { tenantIsolation } from '../middleware/tenantIsolation';

const router = Router();

router.get('/verify', tenantIsolation, async (req, res, next) => {
  try {
    const tenantId = (req as typeof req & { tenantId: string }).tenantId;
    const result = await getContainer().auditChain.verify(tenantId);
    res.json(result);
  } catch (err) {
    next(err);
  }
});

export default router;
