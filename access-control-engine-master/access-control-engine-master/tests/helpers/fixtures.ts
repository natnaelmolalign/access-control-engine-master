import type {
  EvaluationRequest,
  Policy,
  Resource,
  Role,
  RoleAssignment,
  RolePermission,
  Tenant,
  User,
} from '../../src/types/domain';
import type { EvaluationContext } from '../../src/services/EvaluationEngine';

export const tenantA: Tenant = {
  id: 'tenant-a',
  name: 'Acme Corp',
  timezone: 'America/New_York',
};

export const tenantB: Tenant = {
  id: 'tenant-b',
  name: 'Globex',
  timezone: 'Europe/London',
};

export const userAlice: User = {
  id: 'user-alice',
  tenantId: tenantA.id,
  email: 'alice@acme.test',
  displayName: 'Alice',
};

export function baseRequest(overrides: Partial<EvaluationRequest> = {}): EvaluationRequest {
  return {
    tenantId: tenantA.id,
    userId: userAlice.id,
    action: 'read',
    resourceType: 'invoice',
    resourceId: null,
    ...overrides,
  };
}

export function ctx(partial: Partial<EvaluationContext>): EvaluationContext {
  return {
    tenant: tenantA,
    user: userAlice,
    roles: [],
    roleAssignments: [],
    rolePermissions: [],
    resourcePermissions: [],
    policies: [],
    resource: null,
    ...partial,
  };
}

export const roles: Role[] = [
  { id: 'role-viewer', tenantId: tenantA.id, name: 'viewer', parentRoleId: null, priority: 10 },
  { id: 'role-editor', tenantId: tenantA.id, name: 'editor', parentRoleId: 'role-viewer', priority: 20 },
  { id: 'role-admin', tenantId: tenantA.id, name: 'admin', parentRoleId: 'role-editor', priority: 30 },
];

export function rolePerm(
  roleId: string,
  action: string,
  resourceType: string,
  effect: 'grant' | 'deny'
): RolePermission {
  return { roleId, permissionId: `${roleId}-${action}`, action, resourceType, effect };
}

export const invoiceResource: Resource = {
  id: 'res-invoice-1',
  tenantId: tenantA.id,
  resourceType: 'invoice',
  externalId: 'inv-100',
  deleted: false,
};

export function assignment(userId: string, roleId: string, resourceId: string | null = null): RoleAssignment {
  return { userId, roleId, resourceId };
}

export function policy(partial: Partial<Policy> = {}): Policy {
  return {
    id: 'policy-1',
    tenantId: tenantA.id,
    name: 'business-hours',
    effect: 'deny',
    permissionAction: 'read',
    permissionResourceType: 'invoice',
    conditions: { timeWindow: { startHour: 9, endHour: 17 } },
    startsAt: null,
    endsAt: null,
    active: true,
    ...partial,
  };
}
