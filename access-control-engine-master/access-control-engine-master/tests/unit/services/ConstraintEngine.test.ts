import { ConstraintEngine } from '../../../src/services/ConstraintEngine';
import type { TenantConstraint } from '../../../src/types/advanced';
import type { RoleAssignment } from '../../../src/types/domain';

describe('ConstraintEngine', () => {
  const engine = new ConstraintEngine();

  const mutuallyExclusive: TenantConstraint = {
    id: 'c1',
    tenantId: 't',
    constraintType: 'mutually_exclusive_roles',
    config: { groups: [['role-a', 'role-b']] },
    active: true,
  };

  it('rejects mutually exclusive role combination', () => {
    const assignments: RoleAssignment[] = [
      { userId: 'u', roleId: 'role-a', resourceId: null },
      { userId: 'u', roleId: 'role-b', resourceId: null },
    ];
    const result = engine.checkActiveAssignments([mutuallyExclusive], assignments);
    expect(result.valid).toBe(false);
  });

  it('validates new assignment against max roles', () => {
    const maxRoles: TenantConstraint = {
      id: 'c2',
      tenantId: 't',
      constraintType: 'max_roles_per_user',
      config: { max: 2 },
      active: true,
    };
    const existing: RoleAssignment[] = [
      { userId: 'u', roleId: 'r1', resourceId: null },
      { userId: 'u', roleId: 'r2', resourceId: null },
    ];
    const result = engine.validateAssignment([maxRoles], existing, 'r3');
    expect(result.valid).toBe(false);
  });
});
