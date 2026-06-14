import { getDb } from '../config/database';
import type { IAdvancedRepository } from '../repositories/interfaces';
import type { User } from '../types/domain';
import { ConstraintEngine } from './ConstraintEngine';

export class UserService {
  private readonly constraints = new ConstraintEngine();

  constructor(
    private readonly advanced?: IAdvancedRepository,
    constraintEngine?: ConstraintEngine
  ) {
    if (constraintEngine) {
      this.constraints = constraintEngine;
    }
  }
  async create(input: {
    tenantId: string;
    email: string;
    displayName: string;
  }): Promise<User> {
    const [row] = await getDb()('users')
      .insert({
        tenant_id: input.tenantId,
        email: input.email,
        display_name: input.displayName,
      })
      .returning('*');

    return {
      id: String(row.id),
      tenantId: String(row.tenant_id),
      email: String(row.email),
      displayName: String(row.display_name),
    };
  }

  async assignRole(input: {
    tenantId: string;
    userId: string;
    roleId: string;
    resourceId?: string | null;
  }): Promise<void> {
    if (this.advanced) {
      const existing = await getDb()('role_assignments').where({ user_id: input.userId });
      const constraints = await this.advanced.listConstraints(input.tenantId);
      const check = this.constraints.validateAssignment(
        constraints,
        existing.map((r) => ({
          userId: String(r.user_id),
          roleId: String(r.role_id),
          resourceId: r.resource_id ? String(r.resource_id) : null,
        })),
        input.roleId
      );
      if (!check.valid) {
        throw new Error(check.reason ?? 'Constraint violation');
      }
    }

    await getDb()('role_assignments').insert({
      user_id: input.userId,
      role_id: input.roleId,
      resource_id: input.resourceId ?? null,
    });

    if (this.advanced) {
      await this.advanced.bumpCacheVersion(input.tenantId, 'role_assignment');
    }
  }
}
