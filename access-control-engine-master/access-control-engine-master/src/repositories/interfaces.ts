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
import type { Delegation, RoleSnapshot, TenantConstraint } from '../types/advanced';

export interface ITenantRepository {
  findById(id: string): Promise<Tenant | null>;
}

export interface IUserRepository {
  findById(id: string, tenantId: string): Promise<User | null>;
  getAttributes(userId: string): Promise<Record<string, string | number | boolean>>;
}

export interface IRoleRepository {
  listByTenant(tenantId: string): Promise<Role[]>;
  listAssignmentsForUser(userId: string): Promise<RoleAssignment[]>;
  listRolePermissions(tenantId: string): Promise<RolePermission[]>;
}

export interface IResourceRepository {
  findById(id: string, tenantId: string): Promise<Resource | null>;
  listByTenant(tenantId: string): Promise<Resource[]>;
  getAttributes(resourceId: string): Promise<Record<string, string | number | boolean>>;
  listResourcePermissions(userId: string, resourceIds: string[]): Promise<ResourcePermission[]>;
}

export interface IPolicyRepository {
  listActive(tenantId: string): Promise<Policy[]>;
}

export interface IAdvancedRepository {
  getCacheVersion(tenantId: string): Promise<number>;
  bumpCacheVersion(tenantId: string, reason: string): Promise<number>;
  listConstraints(tenantId: string): Promise<TenantConstraint[]>;
  listActiveDelegations(tenantId: string, userId: string, at: Date): Promise<Delegation[]>;
  getSnapshot(snapshotId: string, tenantId: string): Promise<RoleSnapshot | null>;
  getLastAuditChecksum(tenantId: string): Promise<string | null>;
}
