import { getDb } from '../config/database';
import type { IAdvancedRepository } from '../repositories/interfaces';
import type { Role } from '../types/domain';
import { InheritanceResolver } from './InheritanceResolver';

export class RoleService {
  private readonly inheritance = new InheritanceResolver();

  constructor(private readonly advanced?: IAdvancedRepository) {}

  async listByTenant(tenantId: string): Promise<Role[]> {
    const rows = await getDb()('roles').where({ tenant_id: tenantId });
    return rows.map(this.mapRole);
  }

  async create(input: {
    tenantId: string;
    name: string;
    parentRoleId?: string | null;
    priority?: number;
  }): Promise<Role> {
    const roles = await this.listByTenant(input.tenantId);
    const candidate: Role = {
      id: '00000000-0000-0000-0000-000000000099',
      tenantId: input.tenantId,
      name: input.name,
      parentRoleId: input.parentRoleId ?? null,
      priority: input.priority ?? 0,
    };
    this.inheritance.validateNoCycles([...roles, candidate]);

    const [row] = await getDb()('roles')
      .insert({
        tenant_id: input.tenantId,
        name: input.name,
        parent_role_id: input.parentRoleId ?? null,
        priority: input.priority ?? 0,
      })
      .returning('*');

    if (this.advanced) {
      await this.advanced.bumpCacheVersion(input.tenantId, 'role_created');
    }
    return this.mapRole(row);
  }

  async deleteRole(roleId: string, tenantId: string): Promise<void> {
    const db = getDb();
    await db('role_assignments').where({ role_id: roleId }).delete();
    await db('role_permissions').where({ role_id: roleId }).delete();
    await db('roles').where({ id: roleId, tenant_id: tenantId }).delete();
    if (this.advanced) {
      await this.advanced.bumpCacheVersion(tenantId, 'role_deleted');
    }
  }

  private mapRole(row: Record<string, unknown>): Role {
    return {
      id: String(row.id),
      tenantId: String(row.tenant_id),
      name: String(row.name),
      parentRoleId: row.parent_role_id ? String(row.parent_role_id) : null,
      priority: Number(row.priority),
    };
  }
}
