import type { TenantConstraint } from '../types/advanced';
import type { RoleAssignment } from '../types/domain';

export class ConstraintEngine {
  validateAssignment(
    constraints: TenantConstraint[],
    assignments: RoleAssignment[],
    newRoleId: string
  ): { valid: boolean; reason?: string } {
    const simulated = [...assignments, { userId: '', roleId: newRoleId, resourceId: null }];

    for (const constraint of constraints) {
      if (!constraint.active) {
        continue;
      }
      const result = this.checkConstraint(constraint, simulated);
      if (!result.valid) {
        return result;
      }
    }
    return { valid: true };
  }

  checkActiveAssignments(
    constraints: TenantConstraint[],
    assignments: RoleAssignment[]
  ): { valid: boolean; reason?: string } {
    for (const constraint of constraints) {
      const result = this.checkConstraint(constraint, assignments);
      if (!result.valid) {
        return result;
      }
    }
    return { valid: true };
  }

  private checkConstraint(
    constraint: TenantConstraint,
    assignments: RoleAssignment[]
  ): { valid: boolean; reason?: string } {
    const roleIds = new Set(assignments.map((a) => a.roleId));

    switch (constraint.constraintType) {
      case 'mutually_exclusive_roles': {
        const groups = constraint.config.groups as string[][] | undefined;
        if (!groups) {
          return { valid: true };
        }
        for (const group of groups) {
          const matched = group.filter((id) => roleIds.has(id));
          if (matched.length > 1) {
            return {
              valid: false,
              reason: `Mutually exclusive roles assigned: ${matched.join(', ')}`,
            };
          }
        }
        return { valid: true };
      }
      case 'max_roles_per_user': {
        const max = Number(constraint.config.max ?? 0);
        if (max > 0 && roleIds.size > max) {
          return { valid: false, reason: `Exceeds max roles per user (${max})` };
        }
        return { valid: true };
      }
      case 'requires_role': {
        const required = String(constraint.config.roleId ?? '');
        const ifPresent = String(constraint.config.ifRoleId ?? '');
        if (ifPresent && roleIds.has(ifPresent) && !roleIds.has(required)) {
          return {
            valid: false,
            reason: `Role ${ifPresent} requires companion role ${required}`,
          };
        }
        return { valid: true };
      }
      default:
        return { valid: true };
    }
  }
}
