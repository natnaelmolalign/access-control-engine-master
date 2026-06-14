import type { Delegation, RoleSnapshot, TenantConstraint } from '../types/advanced';
import type {
  Policy,
  Resource,
  ResourcePermission,
  Role,
  RoleAssignment,
  RolePermission,
  Tenant,
  User,
} from '../types/domain';

export function mapTenant(row: Record<string, unknown>): Tenant {
  return {
    id: String(row.id),
    name: String(row.name),
    timezone: String(row.timezone),
  };
}

export function mapUser(row: Record<string, unknown>): User {
  return {
    id: String(row.id),
    tenantId: String(row.tenant_id),
    email: String(row.email),
    displayName: String(row.display_name),
  };
}

export function mapRole(row: Record<string, unknown>): Role {
  return {
    id: String(row.id),
    tenantId: String(row.tenant_id),
    name: String(row.name),
    parentRoleId: row.parent_role_id ? String(row.parent_role_id) : null,
    priority: Number(row.priority),
  };
}

export function mapResource(row: Record<string, unknown>): Resource {
  return {
    id: String(row.id),
    tenantId: String(row.tenant_id),
    resourceType: String(row.resource_type),
    externalId: String(row.external_id),
    deleted: Boolean(row.deleted),
    parentResourceId: row.parent_resource_id ? String(row.parent_resource_id) : null,
  };
}

export function mapRoleAssignment(row: Record<string, unknown>): RoleAssignment {
  return {
    userId: String(row.user_id),
    roleId: String(row.role_id),
    resourceId: row.resource_id ? String(row.resource_id) : null,
  };
}

export function mapRolePermission(row: Record<string, unknown>): RolePermission {
  return {
    roleId: String(row.role_id),
    permissionId: String(row.permission_id),
    action: String(row.action),
    resourceType: String(row.resource_type),
    effect: row.effect as RolePermission['effect'],
  };
}

export function mapResourcePermission(row: Record<string, unknown>): ResourcePermission {
  return {
    resourceId: String(row.resource_id),
    userId: String(row.user_id),
    action: String(row.action),
    effect: row.effect as ResourcePermission['effect'],
  };
}

export function mapPolicy(row: Record<string, unknown>): Policy {
  const conditions =
    typeof row.conditions === 'string' ? JSON.parse(row.conditions) : row.conditions;
  return {
    id: String(row.id),
    tenantId: String(row.tenant_id),
    name: String(row.name),
    effect: row.effect as Policy['effect'],
    permissionAction: String(row.permission_action),
    permissionResourceType: String(row.permission_resource_type),
    conditions: conditions ?? {},
    expression: row.expression ? String(row.expression) : null,
    startsAt: row.starts_at ? new Date(String(row.starts_at)) : null,
    endsAt: row.ends_at ? new Date(String(row.ends_at)) : null,
    active: Boolean(row.active),
  };
}

export function mapConstraint(row: Record<string, unknown>): TenantConstraint {
  const config = typeof row.config === 'string' ? JSON.parse(row.config) : row.config;
  return {
    id: String(row.id),
    tenantId: String(row.tenant_id),
    constraintType: row.constraint_type as TenantConstraint['constraintType'],
    config: config ?? {},
    active: Boolean(row.active),
  };
}

export function mapDelegation(row: Record<string, unknown>): Delegation {
  return {
    id: String(row.id),
    tenantId: String(row.tenant_id),
    delegatorUserId: String(row.delegator_user_id),
    delegateeUserId: String(row.delegatee_user_id),
    roleId: String(row.role_id),
    resourceId: row.resource_id ? String(row.resource_id) : null,
    startsAt: new Date(String(row.starts_at)),
    endsAt: new Date(String(row.ends_at)),
    active: Boolean(row.active),
  };
}

export function mapSnapshot(row: Record<string, unknown>): RoleSnapshot {
  const data = typeof row.snapshot_data === 'string' ? JSON.parse(row.snapshot_data) : row.snapshot_data;
  return {
    id: String(row.id),
    tenantId: String(row.tenant_id),
    label: String(row.label),
    capturedAt: new Date(String(row.captured_at)),
    snapshotData: data,
  };
}

export async function loadAttributes(
  db: import('knex').Knex,
  table: 'user_attributes' | 'resource_attributes',
  foreignKey: string,
  id: string
): Promise<Record<string, string | number | boolean>> {
  const keyCol = table === 'user_attributes' ? 'user_id' : 'resource_id';
  const rows = await db(table).where({ [keyCol]: id });
  const out: Record<string, string | number | boolean> = {};
  for (const row of rows) {
    const raw = String(row.value);
    if (raw === 'true' || raw === 'false') {
      out[String(row.key)] = raw === 'true';
    } else if (!Number.isNaN(Number(raw)) && raw.trim() !== '') {
      out[String(row.key)] = Number(raw);
    } else {
      out[String(row.key)] = raw;
    }
  }
  return out;
}
