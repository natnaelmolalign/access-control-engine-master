import { getDb } from '../config/database';
import type {
  IAdvancedRepository,
  IPolicyRepository,
  IResourceRepository,
  IRoleRepository,
  ITenantRepository,
  IUserRepository,
} from './interfaces';
import {
  loadAttributes,
  mapConstraint,
  mapDelegation,
  mapPolicy,
  mapResource,
  mapResourcePermission,
  mapRole,
  mapRoleAssignment,
  mapRolePermission,
  mapSnapshot,
  mapTenant,
  mapUser,
} from './mappers';

export class KnexTenantRepository implements ITenantRepository {
  async findById(id: string) {
    const row = await getDb()('tenants').where({ id }).first();
    return row ? mapTenant(row) : null;
  }
}

export class KnexUserRepository implements IUserRepository {
  async findById(id: string, tenantId: string) {
    const row = await getDb()('users').where({ id, tenant_id: tenantId }).first();
    return row ? mapUser(row) : null;
  }

  async getAttributes(userId: string) {
    return loadAttributes(getDb(), 'user_attributes', 'user_id', userId);
  }
}

export class KnexRoleRepository implements IRoleRepository {
  async listByTenant(tenantId: string) {
    const rows = await getDb()('roles').where({ tenant_id: tenantId });
    return rows.map(mapRole);
  }

  async listAssignmentsForUser(userId: string) {
    const rows = await getDb()('role_assignments').where({ user_id: userId });
    return rows.map(mapRoleAssignment);
  }

  async listRolePermissions(tenantId: string) {
    const rows = await getDb()('role_permissions as rp')
      .join('permissions as p', 'p.id', 'rp.permission_id')
      .join('roles as r', 'r.id', 'rp.role_id')
      .where('r.tenant_id', tenantId)
      .select('rp.*', 'p.action', 'p.resource_type');
    return rows.map(mapRolePermission);
  }
}

export class KnexResourceRepository implements IResourceRepository {
  async findById(id: string, tenantId: string) {
    const row = await getDb()('resources').where({ id, tenant_id: tenantId }).first();
    return row ? mapResource(row) : null;
  }

  async listByTenant(tenantId: string) {
    const rows = await getDb()('resources').where({ tenant_id: tenantId });
    return rows.map(mapResource);
  }

  async getAttributes(resourceId: string) {
    return loadAttributes(getDb(), 'resource_attributes', 'resource_id', resourceId);
  }

  async listResourcePermissions(userId: string, resourceIds: string[]) {
    if (resourceIds.length === 0) {
      return [];
    }
    const rows = await getDb()('resource_permissions')
      .where({ user_id: userId })
      .whereIn('resource_id', resourceIds);
    return rows.map(mapResourcePermission);
  }
}

export class KnexPolicyRepository implements IPolicyRepository {
  async listActive(tenantId: string) {
    const rows = await getDb()('policies').where({ tenant_id: tenantId, active: true });
    return rows.map(mapPolicy);
  }
}

export class KnexAdvancedRepository implements IAdvancedRepository {
  async getCacheVersion(tenantId: string): Promise<number> {
    const row = await getDb()('cache_invalidation_events')
      .where({ tenant_id: tenantId })
      .orderBy('version', 'desc')
      .first();
    return row ? Number(row.version) : 0;
  }

  async bumpCacheVersion(tenantId: string, reason: string): Promise<number> {
    const current = await this.getCacheVersion(tenantId);
    const next = current + 1;
    await getDb()('cache_invalidation_events').insert({
      tenant_id: tenantId,
      version: next,
      reason,
    });
    return next;
  }

  async listConstraints(tenantId: string) {
    const rows = await getDb()('tenant_constraints').where({ tenant_id: tenantId, active: true });
    return rows.map(mapConstraint);
  }

  async listActiveDelegations(tenantId: string, userId: string, at: Date) {
    const rows = await getDb()('delegations')
      .where({ tenant_id: tenantId, delegatee_user_id: userId, active: true })
      .where('starts_at', '<=', at)
      .where('ends_at', '>', at);
    return rows.map(mapDelegation);
  }

  async getSnapshot(snapshotId: string, tenantId: string) {
    const row = await getDb()('role_snapshots').where({ id: snapshotId, tenant_id: tenantId }).first();
    return row ? mapSnapshot(row) : null;
  }

  async getLastAuditChecksum(tenantId: string): Promise<string | null> {
    const row = await getDb()('audit_logs')
      .where({ tenant_id: tenantId })
      .orderBy('created_at', 'desc')
      .first();
    return row ? String(row.checksum) : null;
  }
}
