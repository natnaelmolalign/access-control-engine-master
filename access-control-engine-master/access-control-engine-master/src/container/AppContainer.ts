import { createDefaultAttributeRegistry } from '../attributes/AttributeProviderRegistry';
import {
  KnexAdvancedRepository,
  KnexPolicyRepository,
  KnexResourceRepository,
  KnexRoleRepository,
  KnexTenantRepository,
  KnexUserRepository,
} from '../repositories/KnexRepositories';
import { AuditChainService } from '../services/AuditChainService';
import { AuditService } from '../services/AuditService';
import { BatchEvaluationService } from '../services/BatchEvaluationService';
import { ConstraintEngine } from '../services/ConstraintEngine';
import { DelegationService } from '../services/DelegationService';
import { EffectivePermissionCache } from '../services/EffectivePermissionCache';
import { EvaluationContextLoader } from '../services/EvaluationContextLoader';
import { EvaluationEngine } from '../services/EvaluationEngine';
import { PermissionService } from '../services/PermissionService';
import { PolicyService } from '../services/PolicyService';
import { ResourceService } from '../services/ResourceService';
import { RoleService } from '../services/RoleService';
import { SnapshotService } from '../services/SnapshotService';
import { UserService } from '../services/UserService';

export class AppContainer {
  readonly tenants = new KnexTenantRepository();
  readonly users = new KnexUserRepository();
  readonly roles = new KnexRoleRepository();
  readonly resources = new KnexResourceRepository();
  readonly policies = new KnexPolicyRepository();
  readonly advanced = new KnexAdvancedRepository();

  readonly attributeRegistry = createDefaultAttributeRegistry();
  readonly permissionCache = new EffectivePermissionCache();
  readonly evaluationEngine = new EvaluationEngine();
  readonly contextLoader = new EvaluationContextLoader(
    this.tenants,
    this.users,
    this.roles,
    this.resources,
    this.policies,
    this.advanced
  );
  readonly batchEvaluation = new BatchEvaluationService();
  readonly audit = new AuditService(this.advanced);
  readonly auditChain = new AuditChainService(this.advanced);
  readonly constraints = new ConstraintEngine();
  readonly delegations = new DelegationService();
  readonly snapshots = new SnapshotService();

  readonly userService = new UserService(this.advanced, this.constraints);
  readonly roleService = new RoleService(this.advanced);
  readonly permissionService = new PermissionService(this.advanced);
  readonly resourceService = new ResourceService();
  readonly policyService = new PolicyService();
}

let singleton: AppContainer | null = null;

export function getContainer(): AppContainer {
  if (!singleton) {
    singleton = new AppContainer();
  }
  return singleton;
}
