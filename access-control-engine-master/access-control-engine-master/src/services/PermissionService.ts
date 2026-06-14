import { getDb } from '../config/database';
import type { IAdvancedRepository } from '../repositories/interfaces';
import type { Effect, Permission } from '../types/domain';

export class PermissionService {
  constructor(private readonly advanced?: IAdvancedRepository) {}
  async define(input: {
    tenantId: string;
    action: string;
    resourceType: string;
  }): Promise<Permission> {
    const [row] = await getDb()('permissions')
      .insert({
        tenant_id: input.tenantId,
        action: input.action,
        resource_type: input.resourceType,
      })
      .returning('*');

    return {
      id: String(row.id),
      tenantId: String(row.tenant_id),
      action: String(row.action),
      resourceType: String(row.resource_type),
    };
  }

  async assignToRole(
    roleId: string,
    permissionId: string,
    effect: Effect
  ): Promise<void> {
    const db = getDb();
    const existing = await db('role_permissions')
      .where({ role_id: roleId, permission_id: permissionId })
      .first();

    if (existing) {
      throw new Error('Permission already assigned to role');
    }

    await db('role_permissions').insert({
      role_id: roleId,
      permission_id: permissionId,
      effect,
    });
    const role = await db('roles').where({ id: roleId }).first();
    if (role && this.advanced) {
      await this.advanced.bumpCacheVersion(String(role.tenant_id), 'permission_assigned');
    }
  }

  async bulkAssignToRole(
    roleId: string,
    assignments: Array<{ permissionId: string; effect: Effect }>
  ): Promise<void> {
    const db = getDb();
    const keys = new Set<string>();

    for (const item of assignments) {
      const key = `${roleId}:${item.permissionId}`;
      if (keys.has(key)) {
        throw new Error(`Duplicate permission assignment: ${item.permissionId}`);
      }
      keys.add(key);
    }

    await db.transaction(async (trx) => {
      for (const item of assignments) {
        const existing = await trx('role_permissions')
          .where({ role_id: roleId, permission_id: item.permissionId })
          .first();
        if (existing) {
          throw new Error(`Permission already assigned: ${item.permissionId}`);
        }
        await trx('role_permissions').insert({
          role_id: roleId,
          permission_id: item.permissionId,
          effect: item.effect,
        });
      }
    });
  }
}
