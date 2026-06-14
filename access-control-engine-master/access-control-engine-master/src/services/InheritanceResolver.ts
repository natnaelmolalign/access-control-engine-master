import type { Role, RolePermission, EffectivePermission } from '../types/domain';
import {
  buildRoleAdjacency,
  collectAncestorRoleIds,
  detectCircularInheritance,
  mergeInheritedRoleIds,
} from '../utils/inheritanceUtils';

export class InheritanceResolver {
  validateNoCycles(roles: Role[]): void {
    const cycle = detectCircularInheritance(roles);
    if (cycle) {
      throw new Error(`Circular role inheritance detected: ${cycle.join(' -> ')}`);
    }
  }

  expandRoleIds(userRoleIds: string[], roles: Role[]): string[] {
    this.validateNoCycles(roles);
    const parentById = buildRoleAdjacency(roles);
    return mergeInheritedRoleIds(userRoleIds, parentById);
  }

  resolveEffectiveRolePermissions(
    expandedRoleIds: string[],
    rolePermissions: RolePermission[],
    roles: Role[]
  ): EffectivePermission[] {
    const parentById = buildRoleAdjacency(roles);
    const byKey = new Map<string, EffectivePermission>();

    for (const roleId of expandedRoleIds) {
      const chain = collectAncestorRoleIds(roleId, parentById);
      for (const chainRoleId of chain) {
        const entries = rolePermissions.filter((rp) => rp.roleId === chainRoleId);
        for (const entry of entries) {
          const key = `${entry.resourceType}:${entry.action}:${chainRoleId}`;
          const existing = byKey.get(key);
          const isDirectOnRequestedRole = chainRoleId === roleId;
          if (!existing || isDirectOnRequestedRole) {
            byKey.set(key, {
              action: entry.action,
              resourceType: entry.resourceType,
              effect: entry.effect,
              source: isDirectOnRequestedRole ? 'role-direct' : 'role-inherited',
              roleId: chainRoleId,
            });
          }
        }
      }
    }

    return Array.from(byKey.values());
  }
}
