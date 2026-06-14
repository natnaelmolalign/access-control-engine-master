import type { Delegation } from '../types/advanced';
import type { RoleAssignment } from '../types/domain';

export class DelegationService {
  toRoleAssignments(delegations: Delegation[], userId: string): RoleAssignment[] {
    return delegations
      .filter((d) => d.delegateeUserId === userId && d.active)
      .map((d) => ({
        userId,
        roleId: d.roleId,
        resourceId: d.resourceId,
      }));
  }

  isImpersonationAllowed(
    delegatorId: string,
    delegateeId: string,
    delegations: Delegation[]
  ): boolean {
    return delegations.some(
      (d) => d.delegatorUserId === delegatorId && d.delegateeUserId === delegateeId && d.active
    );
  }
}
