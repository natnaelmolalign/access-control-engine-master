import type { Resource } from '../types/domain';

export class ResourceHierarchyService {
  resolveAncestorChain(resourceId: string, allResources: Resource[]): string[] {
    const byId = new Map(allResources.map((r) => [r.id, r]));
    const chain: string[] = [];
    const seen = new Set<string>();
    let current: string | null = resourceId;

    while (current) {
      if (seen.has(current)) {
        break;
      }
      seen.add(current);
      chain.push(current);
      const resource = byId.get(current);
      current = resource?.parentResourceId ?? null;
    }

    return chain;
  }

  expandResourcePermissionsForHierarchy<T extends { resourceId: string; action: string; effect: string }>(
    permissions: T[],
    resourceChain: string[]
  ): T[] {
    const byResource = new Map<string, T[]>();
    for (const perm of permissions) {
      const list = byResource.get(perm.resourceId) ?? [];
      list.push(perm);
      byResource.set(perm.resourceId, list);
    }

    const merged: T[] = [];
    for (const resourceId of resourceChain) {
      const entries = byResource.get(resourceId);
      if (entries) {
        merged.push(...entries);
      }
    }
    return merged;
  }
}
