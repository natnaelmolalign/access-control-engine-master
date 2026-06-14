import { getDb } from '../config/database';
import type { Effect, Resource } from '../types/domain';

export class ResourceService {
  async create(input: {
    tenantId: string;
    resourceType: string;
    externalId: string;
    parentResourceId?: string | null;
  }): Promise<Resource> {
    const [row] = await getDb()('resources')
      .insert({
        tenant_id: input.tenantId,
        resource_type: input.resourceType,
        external_id: input.externalId,
        parent_resource_id: input.parentResourceId ?? null,
      })
      .returning('*');

    return this.map(row);
  }

  async getById(id: string, tenantId: string): Promise<Resource | null> {
    const row = await getDb()('resources').where({ id, tenant_id: tenantId }).first();
    return row ? this.map(row) : null;
  }

  async setResourcePermission(input: {
    resourceId: string;
    userId: string;
    action: string;
    effect: Effect;
  }): Promise<void> {
    await getDb()('resource_permissions')
      .insert({
        resource_id: input.resourceId,
        user_id: input.userId,
        action: input.action,
        effect: input.effect,
      })
      .onConflict(['resource_id', 'user_id', 'action'])
      .merge({ effect: input.effect });
  }

  private map(row: Record<string, unknown>): Resource {
    return {
      id: String(row.id),
      tenantId: String(row.tenant_id),
      resourceType: String(row.resource_type),
      externalId: String(row.external_id),
      deleted: Boolean(row.deleted),
      parentResourceId: row.parent_resource_id ? String(row.parent_resource_id) : null,
    };
  }
}
