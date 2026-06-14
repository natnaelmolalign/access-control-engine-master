import type { Role, RoleAssignment, RolePermission } from './domain';

export interface TenantConstraint {
  id: string;
  tenantId: string;
  constraintType: 'mutually_exclusive_roles' | 'max_roles_per_user' | 'requires_role';
  config: Record<string, unknown>;
  active: boolean;
}

export interface Delegation {
  id: string;
  tenantId: string;
  delegatorUserId: string;
  delegateeUserId: string;
  roleId: string;
  resourceId: string | null;
  startsAt: Date;
  endsAt: Date;
  active: boolean;
}

export interface RoleSnapshot {
  id: string;
  tenantId: string;
  label: string;
  capturedAt: Date;
  snapshotData: {
    roles: Role[];
    roleAssignments: RoleAssignment[];
    rolePermissions: RolePermission[];
  };
}

export interface EvaluationTraceStep {
  order: number;
  stage: string;
  detail: string;
  outcome: 'continue' | 'allow' | 'deny' | 'skip';
}

export interface EvaluationTrace {
  steps: EvaluationTraceStep[];
  finalDecision: 'allow' | 'deny';
  finalReason: string;
}

export interface BatchEvaluationItem {
  id: string;
  action: string;
  resourceType: string;
  resourceId?: string | null;
}

export interface BatchEvaluationResult {
  id: string;
  decision: 'allow' | 'deny';
  reason: string;
}

export interface AttributeContext {
  user: Record<string, string | number | boolean>;
  resource: Record<string, string | number | boolean>;
  environment: Record<string, string | number | boolean>;
}
