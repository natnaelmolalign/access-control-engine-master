import type { Role } from '../types/domain';

export function buildRoleAdjacency(roles: Role[]): Map<string, string | null> {
  const map = new Map<string, string | null>();
  for (const role of roles) {
    map.set(role.id, role.parentRoleId);
  }
  return map;
}

export function detectCircularInheritance(roles: Role[]): string[] | null {
  const parentById = buildRoleAdjacency(roles);
  const visiting = new Set<string>();
  const visited = new Set<string>();

  const dfs = (roleId: string, stack: string[]): string[] | null => {
    if (visiting.has(roleId)) {
      const cycleStart = stack.indexOf(roleId);
      return stack.slice(cycleStart).concat(roleId);
    }
    if (visited.has(roleId)) {
      return null;
    }
    visiting.add(roleId);
    stack.push(roleId);
    const parentId = parentById.get(roleId);
    if (parentId) {
      const cycle = dfs(parentId, stack);
      if (cycle) {
        return cycle;
      }
    }
    stack.pop();
    visiting.delete(roleId);
    visited.add(roleId);
    return null;
  };

  for (const role of roles) {
    const cycle = dfs(role.id, []);
    if (cycle) {
      return cycle;
    }
  }
  return null;
}

export function collectAncestorRoleIds(
  roleId: string,
  parentById: Map<string, string | null>
): string[] {
  const chain: string[] = [];
  const seen = new Set<string>();
  let current: string | null = roleId;

  while (current) {
    if (seen.has(current)) {
      break;
    }
    seen.add(current);
    chain.push(current);
    current = parentById.get(current) ?? null;
  }

  return chain;
}

export function mergeInheritedRoleIds(roleIds: string[], parentById: Map<string, string | null>): string[] {
  const ordered: string[] = [];
  const seen = new Set<string>();

  for (const roleId of roleIds) {
    const chain = collectAncestorRoleIds(roleId, parentById);
    for (const id of chain) {
      if (!seen.has(id)) {
        seen.add(id);
        ordered.push(id);
      }
    }
  }

  return ordered;
}
