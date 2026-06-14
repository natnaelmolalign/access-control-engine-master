import type { Effect, Role } from '../types/domain';

export interface RoleEffectEntry {
  roleId: string;
  effect: Effect;
  priority: number;
}

export function resolveRoleConflicts(entries: RoleEffectEntry[]): Effect | null {
  if (entries.length === 0) {
    return null;
  }

  const denies = entries.filter((e) => e.effect === 'deny');
  if (denies.length > 0) {
    denies.sort((a, b) => b.priority - a.priority);
    return 'deny';
  }

  const grants = entries.filter((e) => e.effect === 'grant');
  if (grants.length === 0) {
    return null;
  }

  grants.sort((a, b) => b.priority - a.priority);
  return 'grant';
}

export function rolePriorityMap(roles: Role[]): Map<string, number> {
  const map = new Map<string, number>();
  for (const role of roles) {
    map.set(role.id, role.priority);
  }
  return map;
}
