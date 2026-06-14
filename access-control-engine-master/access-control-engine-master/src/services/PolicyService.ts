import { getDb } from '../config/database';
import type { Effect, Policy, PolicyConditions } from '../types/domain';

export class PolicyService {
  async create(input: {
    tenantId: string;
    name: string;
    effect: Effect;
    permissionAction: string;
    permissionResourceType: string;
    conditions?: PolicyConditions;
    expression?: string | null;
    startsAt?: Date | null;
    endsAt?: Date | null;
  }): Promise<Policy> {
    const [row] = await getDb()('policies')
      .insert({
        tenant_id: input.tenantId,
        name: input.name,
        effect: input.effect,
        permission_action: input.permissionAction,
        permission_resource_type: input.permissionResourceType,
        conditions: JSON.stringify(input.conditions ?? {}),
        expression: input.expression ?? null,
        starts_at: input.startsAt ?? null,
        ends_at: input.endsAt ?? null,
      })
      .returning('*');

    return this.map(row);
  }

  async listActive(tenantId: string): Promise<Policy[]> {
    const rows = await getDb()('policies').where({ tenant_id: tenantId, active: true });
    return rows.map((row) => this.map(row));
  }

  private map(row: Record<string, unknown>): Policy {
    return {
      id: String(row.id),
      tenantId: String(row.tenant_id),
      name: String(row.name),
      effect: row.effect as Effect,
      permissionAction: String(row.permission_action),
      permissionResourceType: String(row.permission_resource_type),
      conditions: typeof row.conditions === 'string' ? JSON.parse(row.conditions) : (row.conditions as PolicyConditions),
      startsAt: row.starts_at ? new Date(String(row.starts_at)) : null,
      endsAt: row.ends_at ? new Date(String(row.ends_at)) : null,
      active: Boolean(row.active),
    };
  }
}
