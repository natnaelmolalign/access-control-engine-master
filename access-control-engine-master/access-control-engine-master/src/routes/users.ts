import { Router } from 'express';
import { UserService } from '../services/UserService';
import { tenantIsolation } from '../middleware/tenantIsolation';
import { requireJsonBody } from '../middleware/validator';

const router = Router();
const users = new UserService();

router.post('/', tenantIsolation, requireJsonBody(['email', 'displayName']), async (req, res, next) => {
  try {
    const tenantId = (req as typeof req & { tenantId: string }).tenantId;
    const created = await users.create({
      tenantId,
      email: req.body.email,
      displayName: req.body.displayName,
    });
    res.status(201).json(created);
  } catch (err) {
    next(err);
  }
});

export default router;
