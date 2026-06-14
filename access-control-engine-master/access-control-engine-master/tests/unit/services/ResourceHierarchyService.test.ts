import { ResourceHierarchyService } from '../../../src/services/ResourceHierarchyService';
import type { Resource } from '../../../src/types/domain';

describe('ResourceHierarchyService', () => {
  const svc = new ResourceHierarchyService();

  const resources: Resource[] = [
    { id: 'root', tenantId: 't', resourceType: 'folder', externalId: 'r', deleted: false, parentResourceId: null },
    { id: 'child', tenantId: 't', resourceType: 'invoice', externalId: 'c', deleted: false, parentResourceId: 'root' },
    { id: 'leaf', tenantId: 't', resourceType: 'invoice', externalId: 'l', deleted: false, parentResourceId: 'child' },
  ];

  it('resolves ancestor chain leaf to root', () => {
    expect(svc.resolveAncestorChain('leaf', resources)).toEqual(['leaf', 'child', 'root']);
  });

  it('inherits permissions from ancestor resources', () => {
    const perms = [
      { resourceId: 'root', action: 'read', effect: 'grant' },
      { resourceId: 'leaf', action: 'write', effect: 'deny' },
    ];
    const expanded = svc.expandResourcePermissionsForHierarchy(perms, ['leaf', 'child', 'root']);
    expect(expanded).toHaveLength(2);
    expect(expanded.map((p) => p.action).sort()).toEqual(['read', 'write']);
  });
});
