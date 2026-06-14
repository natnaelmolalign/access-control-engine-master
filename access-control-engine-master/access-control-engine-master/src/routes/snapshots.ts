import { Router } from 'express';
import { getContainer } from '../container/AppContainer';
import { tenantIsolation } from '../middleware/tenantIsolation';
import { requireJsonBody } from '../middleware/validator';

const router = Router();

router.post('/', tenantIsolation, requireJsonBody(['label']), async (req, res, next) => {
  try {
    const tenantId = (req as typeof req & { tenantId: string }).tenantId;
    const c = getContainer();
    const roles = await c.roles.listByTenant(tenantId);
    const rolePermissions = await c.roles.listRolePermissions(tenantId);
    const assignments = await c.roles.listAssignmentsForUser(req.body.userId ?? '');

    const snapshot = await c.snapshots.capture(tenantId, req.body.label, {
      roles,
      roleAssignments: assignments,
      rolePermissions,
    });
    res.status(201).json(snapshot);
  } catch (err) {
    next(err);
  }
});

export default router;
