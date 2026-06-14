import type { EvaluationContext } from './EvaluationEngine';
import type {
  IAdvancedRepository,
  IPolicyRepository,
  IResourceRepository,
  IRoleRepository,
  ITenantRepository,
  IUserRepository,
} from '../repositories/interfaces';
import { DelegationService } from './DelegationService';
import { ResourceHierarchyService } from './ResourceHierarchyService';

export interface LoadContextOptions {
  snapshotId?: string;
  asOf?: Date;
  impersonatorUserId?: string;
}

export class EvaluationContextLoader {
  private readonly hierarchy = new ResourceHierarchyService();
  private readonly delegations = new DelegationService();

  constructor(
    private readonly tenants: ITenantRepository,
    private readonly users: IUserRepository,
    private readonly roles: IRoleRepository,
    private readonly resources: IResourceRepository,
    private readonly policies: IPolicyRepository,
    private readonly advanced: IAdvancedRepository
  ) {}

  async load(
    tenantId: string,
    userId: string,
    resourceId: string | null,
    options: LoadContextOptions = {}
  ): Promise<EvaluationContext> {
    const at = options.asOf ?? new Date();
    const tenant = await this.tenants.findById(tenantId);
    if (!tenant) {
      throw new Error('Tenant not found');
    }

    const user = await this.users.findById(userId, tenantId);
    if (!user) {
      throw new Error('User not found');
    }

    let roleList = await this.roles.listByTenant(tenantId);
    let assignments = await this.roles.listAssignmentsForUser(userId);
    let rolePermissions = await this.roles.listRolePermissions(tenantId);

    if (options.snapshotId) {
      const snapshot = await this.advanced.getSnapshot(options.snapshotId, tenantId);
      if (!snapshot) {
        throw new Error('Snapshot not found');
      }
      roleList = snapshot.snapshotData.roles;
      assignments = snapshot.snapshotData.roleAssignments.filter((a) => a.userId === userId);
      rolePermissions = snapshot.snapshotData.rolePermissions;
    }

    const activeDelegations = await this.advanced.listActiveDelegations(tenantId, userId, at);
    const delegatedAssignments = this.delegations.toRoleAssignments(activeDelegations, userId);
    assignments = [...assignments, ...delegatedAssignments];

    const allResources = await this.resources.listByTenant(tenantId);
    let resource = resourceId
      ? allResources.find((r) => r.id === resourceId) ?? (await this.resources.findById(resourceId, tenantId))
      : null;

    const resourceChain = resource ? this.hierarchy.resolveAncestorChain(resource.id, allResources) : [];
    const resourcePermissions = await this.resources.listResourcePermissions(userId, resourceChain);

    const policyList = await this.policies.listActive(tenantId);
    const constraints = await this.advanced.listConstraints(tenantId);

    const userAttrs = await this.users.getAttributes(userId);
    const resourceAttrs = resource ? await this.resources.getAttributes(resource.id) : {};

    return {
      tenant,
      user,
      roles: roleList,
      roleAssignments: assignments,
      rolePermissions,
      resourcePermissions,
      policies: policyList,
      resource,
      allResources,
      resourceChain,
      constraints,
      storedAttributes: {
        user: userAttrs,
        resource: resourceAttrs,
        environment: {},
      },
      cacheVersion: await this.advanced.getCacheVersion(tenantId),
      impersonatorUserId: options.impersonatorUserId ?? null,
    };
  }
}
