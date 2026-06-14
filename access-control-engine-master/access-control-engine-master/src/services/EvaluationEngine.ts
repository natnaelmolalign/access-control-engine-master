import type { AttributeContext, EvaluationTrace, EvaluationTraceStep, TenantConstraint } from '../types/advanced';
import type {
  Decision,
  EvaluationRequest,
  EvaluationResult,
  Policy,
  Resource,
  ResourcePermission,
  Role,
  RoleAssignment,
  RolePermission,
  Tenant,
  User,
} from '../types/domain';
import { createDefaultAttributeRegistry } from '../attributes/AttributeProviderRegistry';
import { PolicyDslEvaluator } from '../dsl/evaluator';
import {
  hasExplicitGrant,
  matchesPermission,
} from '../utils/evaluationUtils';
import { policyApplies } from '../utils/policyUtils';
import { rolePriorityMap, type RoleEffectEntry } from '../utils/conflictUtils';
import { ConflictResolver } from './ConflictResolver';
import { ConstraintEngine } from './ConstraintEngine';
import { InheritanceResolver } from './InheritanceResolver';
import { ResourceHierarchyService } from './ResourceHierarchyService';

export interface EvaluationContext {
  tenant: Tenant;
  user: User;
  roles: Role[];
  roleAssignments: RoleAssignment[];
  rolePermissions: RolePermission[];
  resourcePermissions: ResourcePermission[];
  policies: Policy[];
  resource: Resource | null;
  allResources?: Resource[];
  resourceChain?: string[];
  constraints?: TenantConstraint[];
  storedAttributes?: Partial<AttributeContext>;
  cacheVersion?: number;
  impersonatorUserId?: string | null;
}

class TraceCollector {
  private order = 0;
  readonly steps: EvaluationTraceStep[] = [];

  add(stage: string, detail: string, outcome: EvaluationTraceStep['outcome']): void {
    this.order += 1;
    this.steps.push({ order: this.order, stage, detail, outcome });
  }

  build(decision: Decision, reason: string): EvaluationTrace {
    return {
      steps: this.steps,
      finalDecision: decision,
      finalReason: reason,
    };
  }
}

export class EvaluationEngine {
  private readonly inheritance = new InheritanceResolver();
  private readonly conflicts = new ConflictResolver();
  private readonly constraints = new ConstraintEngine();
  private readonly hierarchy = new ResourceHierarchyService();
  private readonly dsl = new PolicyDslEvaluator();
  private readonly attributes = createDefaultAttributeRegistry();

  evaluate(request: EvaluationRequest, ctx: EvaluationContext): EvaluationResult {
    return this.evaluateInternal(request, ctx, null);
  }

  evaluateWithTrace(request: EvaluationRequest, ctx: EvaluationContext): EvaluationResult {
    const trace = new TraceCollector();
    const result = this.evaluateInternal(request, ctx, trace);
    result.trace = trace.build(result.decision, result.reason);
    return result;
  }

  private evaluateInternal(
    request: EvaluationRequest,
    ctx: EvaluationContext,
    trace: TraceCollector | null
  ): EvaluationResult {
    const { action, resourceType } = request;
    const at = request.context?.at ?? new Date();

    if (ctx.user.tenantId !== request.tenantId) {
      trace?.add('tenant_guard', 'User tenant mismatch', 'deny');
      return { decision: 'deny', reason: 'User does not belong to tenant' };
    }
    trace?.add('tenant_guard', 'User belongs to tenant', 'continue');

    if (ctx.resource) {
      if (ctx.resource.tenantId !== request.tenantId) {
        trace?.add('resource_guard', 'Cross-tenant resource', 'deny');
        return { decision: 'deny', reason: 'Resource belongs to a different tenant' };
      }
      if (ctx.resource.deleted) {
        trace?.add('resource_guard', 'Resource deleted', 'deny');
        return { decision: 'deny', reason: 'Resource has been deleted' };
      }
    }
    trace?.add('resource_guard', 'Resource checks passed', 'continue');

    const chain =
      ctx.resourceChain ??
      (request.resourceId && ctx.allResources
        ? this.hierarchy.resolveAncestorChain(request.resourceId, ctx.allResources)
        : request.resourceId
          ? [request.resourceId]
          : []);

    let resourcePerms = ctx.resourcePermissions.filter((rp) => rp.userId === request.userId);
    if (chain.length > 0) {
      resourcePerms = this.hierarchy.expandResourcePermissionsForHierarchy(resourcePerms, chain);
    } else if (request.resourceId) {
      resourcePerms = resourcePerms.filter((rp) => rp.resourceId === request.resourceId);
    }

    const resourceDenies = resourcePerms.filter(
      (rp) => rp.effect === 'deny' && rp.action === action
    );
    if (resourceDenies.length > 0) {
      trace?.add('resource_deny', `Denies on chain: ${chain.join(' -> ')}`, 'deny');
      return {
        decision: 'deny',
        reason: 'Explicit resource-level deny',
        matchedRule: 'resource-deny',
      };
    }

    const resourceGrants = resourcePerms.filter(
      (rp) => rp.effect === 'grant' && rp.action === action
    );
    if (resourceGrants.length > 0) {
      trace?.add('resource_grant', `Grant on chain: ${chain.join(' -> ')}`, 'allow');
      return this.finalizeAllow(request, ctx, {
        decision: 'allow',
        reason: 'Explicit resource-level grant',
        matchedRule: 'resource-grant',
      }, trace);
    }
    trace?.add('resource_permissions', 'No resource-level match', 'continue');

    const applicableAssignments = ctx.roleAssignments.filter((ra) => {
      if (ra.userId !== request.userId) {
        return false;
      }
      if (request.resourceId) {
        return ra.resourceId === null || ra.resourceId === request.resourceId;
      }
      return ra.resourceId === null;
    });

    const assignedRoleIds = [...new Set(applicableAssignments.map((ra) => ra.roleId))];
    if (assignedRoleIds.length === 0) {
      trace?.add('roles', 'No applicable role assignments', 'deny');
      return { decision: 'deny', reason: 'No roles assigned; default deny' };
    }
    trace?.add('roles', `Assigned roles: ${assignedRoleIds.join(', ')}`, 'continue');

    if (ctx.constraints && ctx.constraints.length > 0) {
      const sod = this.constraints.checkActiveAssignments(ctx.constraints, applicableAssignments);
      if (!sod.valid) {
        trace?.add('constraints', sod.reason ?? 'Constraint violation', 'deny');
        return { decision: 'deny', reason: sod.reason ?? 'Constraint violation' };
      }
      trace?.add('constraints', 'Separation-of-duty checks passed', 'continue');
    }

    const expandedRoleIds = this.inheritance.expandRoleIds(assignedRoleIds, ctx.roles);
    const effective = this.inheritance.resolveEffectiveRolePermissions(
      expandedRoleIds,
      ctx.rolePermissions,
      ctx.roles
    );

    const relevant = effective.filter((p) => matchesPermission(p, action, resourceType));
    const denyEntries: RoleEffectEntry[] = [];
    const grantEntries: RoleEffectEntry[] = [];
    const priorities = rolePriorityMap(ctx.roles);

    for (const perm of relevant) {
      const entry: RoleEffectEntry = {
        roleId: perm.roleId ?? '',
        effect: perm.effect,
        priority: priorities.get(perm.roleId ?? '') ?? 0,
      };
      if (perm.effect === 'deny') {
        denyEntries.push(entry);
      } else {
        grantEntries.push(entry);
      }
    }

    if (denyEntries.length > 0) {
      const effect = this.conflicts.resolve(denyEntries);
      if (effect === 'deny') {
        trace?.add('role_deny', 'Role-level deny wins', 'deny');
        return {
          decision: 'deny',
          reason: 'Role-level deny via inheritance or direct assignment',
          matchedRule: 'role-deny',
        };
      }
    }

    if (grantEntries.length > 0) {
      const effect = this.conflicts.resolve(grantEntries);
      if (effect === 'grant') {
        trace?.add('role_grant', 'Role-level grant candidate', 'continue');
        const policyResult = this.evaluatePolicies(request, ctx, at, 'grant', trace);
        if (policyResult) {
          return policyResult;
        }
        return this.finalizeAllow(request, ctx, {
          decision: 'allow',
          reason: 'Role-level grant after conflict resolution',
          matchedRule: 'role-grant',
        }, trace);
      }
    }

    const denyPolicy = this.evaluatePolicies(request, ctx, at, 'deny', trace);
    if (denyPolicy) {
      return denyPolicy;
    }

    trace?.add('default', 'No matching grant', 'deny');
    return { decision: 'deny', reason: 'No matching grant; default deny' };
  }

  private finalizeAllow(
    request: EvaluationRequest,
    ctx: EvaluationContext,
    result: EvaluationResult,
    trace: TraceCollector | null
  ): EvaluationResult {
    if (ctx.constraints && ctx.constraints.length > 0) {
      const applicable = ctx.roleAssignments.filter((ra) => ra.userId === request.userId);
      const sod = this.constraints.checkActiveAssignments(ctx.constraints, applicable);
      if (!sod.valid) {
        trace?.add('constraints', sod.reason ?? 'Constraint blocked allow', 'deny');
        return { decision: 'deny', reason: sod.reason ?? 'Constraint violation' };
      }
    }
    trace?.add('allow', result.reason, 'allow');
    return result;
  }

  private evaluatePolicies(
    request: EvaluationRequest,
    ctx: EvaluationContext,
    at: Date,
    mode: 'grant' | 'deny',
    trace: TraceCollector | null
  ): EvaluationResult | null {
    const attributeCtx = this.attributes.build(
      request,
      ctx.storedAttributes ?? {},
      ctx.tenant.timezone
    );

    const matching = ctx.policies.filter((policy) => {
      const baseMatch = policyApplies(
        policy,
        request.action,
        request.resourceType,
        at,
        ctx.tenant.timezone,
        request.context
      );
      if (!baseMatch) {
        return false;
      }
      if (policy.expression) {
        return this.dsl.evaluate(policy.expression, attributeCtx);
      }
      return true;
    });

    trace?.add('policies', `Matched ${matching.length} policies (mode=${mode})`, 'continue');

    for (const policy of matching) {
      if (policy.effect === 'deny' && mode === 'deny') {
        return {
          decision: 'deny',
          reason: `Policy deny: ${policy.name}`,
          matchedRule: `policy:${policy.id}`,
        };
      }
    }

    if (mode === 'grant') {
      const grantPolicies = matching.filter((p) => p.effect === 'grant');
      if (grantPolicies.length > 0) {
        const hasRoleGrant = hasExplicitGrant(
          ctx.rolePermissions.map((rp) => ({
            action: rp.action,
            resourceType: rp.resourceType,
            effect: rp.effect,
            source: 'role',
          })),
          request.action,
          request.resourceType
        );
        if (!hasRoleGrant && grantPolicies.length > 0) {
          return {
            decision: 'allow',
            reason: `Policy grant: ${grantPolicies[0].name}`,
            matchedRule: `policy:${grantPolicies[0].id}`,
          };
        }
      }

      const conditionalDeny = matching.find((p) => p.effect === 'deny');
      if (conditionalDeny) {
        return {
          decision: 'deny',
          reason: `Policy deny: ${conditionalDeny.name}`,
          matchedRule: `policy:${conditionalDeny.id}`,
        };
      }
    }

    return null;
  }

  summarizeEffective(
    request: EvaluationRequest,
    ctx: EvaluationContext
  ): { allows: string[]; denies: string[] } {
    const result = this.evaluate(request, ctx);
    const key = `${request.resourceType}:${request.action}`;
    if (result.decision === 'allow') {
      return { allows: [key], denies: [] };
    }
    return { allows: [], denies: [key] };
  }
}
