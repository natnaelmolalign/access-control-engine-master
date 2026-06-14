import { detectCircularInheritance } from '../../../src/utils/inheritanceUtils';
import type { Role } from '../../../src/types/domain';

describe('inheritanceUtils', () => {
  it('detects a three-level circular inheritance chain', () => {
    const roles: Role[] = [
      { id: 'a', tenantId: 't', name: 'A', parentRoleId: 'c', priority: 0 },
      { id: 'b', tenantId: 't', name: 'B', parentRoleId: 'a', priority: 0 },
      { id: 'c', tenantId: 't', name: 'C', parentRoleId: 'b', priority: 0 },
    ];
    const cycle = detectCircularInheritance(roles);
    expect(cycle).not.toBeNull();
    expect(cycle?.length).toBeGreaterThanOrEqual(3);
  });

  it('allows diamond inheritance without duplicate traversal errors', () => {
    const roles: Role[] = [
      { id: 'base', tenantId: 't', name: 'Base', parentRoleId: null, priority: 0 },
      { id: 'left', tenantId: 't', name: 'Left', parentRoleId: 'base', priority: 0 },
      { id: 'right', tenantId: 't', name: 'Right', parentRoleId: 'base', priority: 0 },
      { id: 'child', tenantId: 't', name: 'Child', parentRoleId: 'left', priority: 0 },
    ];
    expect(detectCircularInheritance(roles)).toBeNull();
  });
});
