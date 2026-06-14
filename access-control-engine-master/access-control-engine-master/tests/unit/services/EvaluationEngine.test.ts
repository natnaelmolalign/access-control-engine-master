import { EvaluationEngine } from '../../../src/services/EvaluationEngine';
import {
  baseRequest,
  ctx,
  invoiceResource,
  policy,
  rolePerm,
  roles,
  assignment,
  tenantB,
  userAlice,
} from '../../helpers/fixtures';

describe('EvaluationEngine', () => {
  const engine = new EvaluationEngine();

  it('denies users with no role assignments', () => {
    const result = engine.evaluate(baseRequest(), ctx({}));
    expect(result.decision).toBe('deny');
    expect(result.reason).toMatch(/No roles assigned/i);
  });

  it('denies cross-tenant resource access', () => {
    const foreignResource = { ...invoiceResource, tenantId: tenantB.id };
    const result = engine.evaluate(
      baseRequest({ resourceId: foreignResource.id }),
      ctx({
        roles,
        roleAssignments: [assignment(userAlice.id, 'role-viewer')],
        rolePermissions: [rolePerm('role-viewer', 'read', 'invoice', 'grant')],
        resource: foreignResource,
      })
    );
    expect(result.decision).toBe('deny');
    expect(result.reason).toMatch(/different tenant/i);
  });

  it('resource-level grant overrides role-level deny', () => {
    const result = engine.evaluate(
      baseRequest({ resourceId: invoiceResource.id }),
      ctx({
        roles,
        roleAssignments: [assignment(userAlice.id, 'role-viewer')],
        rolePermissions: [rolePerm('role-viewer', 'read', 'invoice', 'deny')],
        resourcePermissions: [
          {
            resourceId: invoiceResource.id,
            userId: userAlice.id,
            action: 'read',
            effect: 'grant',
          },
        ],
        resource: invoiceResource,
      })
    );
    expect(result.decision).toBe('allow');
    expect(result.matchedRule).toBe('resource-grant');
  });

  it('explicit deny on one role wins over grant on another', () => {
    const result = engine.evaluate(
      baseRequest(),
      ctx({
        roles,
        roleAssignments: [
          assignment(userAlice.id, 'role-viewer'),
          assignment(userAlice.id, 'role-editor'),
        ],
        rolePermissions: [
          rolePerm('role-viewer', 'read', 'invoice', 'grant'),
          rolePerm('role-editor', 'read', 'invoice', 'deny'),
        ],
      })
    );
    expect(result.decision).toBe('deny');
    expect(result.matchedRule).toBe('role-deny');
  });

  it('denies access to deleted resources', () => {
    const deleted = { ...invoiceResource, deleted: true };
    const result = engine.evaluate(
      baseRequest({ resourceId: deleted.id }),
      ctx({
        roles,
        roleAssignments: [assignment(userAlice.id, 'role-admin')],
        rolePermissions: [rolePerm('role-admin', 'read', 'invoice', 'grant')],
        resource: deleted,
      })
    );
    expect(result.decision).toBe('deny');
    expect(result.reason).toMatch(/deleted/i);
  });

  it('child role explicit deny overrides inherited grant from grandparent', () => {
    const result = engine.evaluate(
      baseRequest({ action: 'export', resourceType: 'report' }),
      ctx({
        roles,
        roleAssignments: [assignment(userAlice.id, 'role-editor')],
        rolePermissions: [
          rolePerm('role-viewer', 'export', 'report', 'grant'),
          rolePerm('role-editor', 'export', 'report', 'deny'),
        ],
      })
    );
    expect(result.decision).toBe('deny');
  });

  it('scoped role assignment does not apply globally when resourceId is set', () => {
    const result = engine.evaluate(
      baseRequest({ resourceId: null }),
      ctx({
        roles,
        roleAssignments: [assignment(userAlice.id, 'role-viewer', invoiceResource.id)],
        rolePermissions: [rolePerm('role-viewer', 'read', 'invoice', 'grant')],
      })
    );
    expect(result.decision).toBe('deny');
  });
});
