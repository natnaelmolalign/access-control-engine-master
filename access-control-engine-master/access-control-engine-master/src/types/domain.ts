export type Effect = 'grant' | 'deny';
export type Decision = 'allow' | 'deny';

export interface Tenant {
  id: string;
  name: string;
  timezone: string;
}

export interface User {
  id: string;
  tenantId: string;
  email: string;
  displayName: string;
}

export interface Role {
  id: string;
  tenantId: string;
  name: string;
  parentRoleId: string | null;
  priority: number;
}

export interface Permission {
  id: string;
  tenantId: string;
  action: string;
  resourceType: string;
}

export interface RolePermission {
  roleId: string;
  permissionId: string;
  action: string;
  resourceType: string;
  effect: Effect;
}

export interface Resource {
  id: string;
  tenantId: string;
  resourceType: string;
  externalId: string;
  deleted: boolean;
  parentResourceId?: string | null;
}

export interface RoleAssignment {
  userId: string;
  roleId: string;
  resourceId: string | null;
}

export interface ResourcePermission {
  resourceId: string;
  userId: string;
  action: string;
  effect: Effect;
}

export interface PolicyConditions {
  timeWindow?: { startHour: number; endHour: number };
  ipRanges?: string[];
  resourceAttributes?: Record<string, string | number | boolean>;
  userAttributes?: Record<string, string | number | boolean>;
}

export interface Policy {
  id: string;
  tenantId: string;
  name: string;
  effect: Effect;
  permissionAction: string;
  permissionResourceType: string;
  conditions: PolicyConditions;
  expression?: string | null;
  startsAt: Date | null;
  endsAt: Date | null;
  active: boolean;
}

export interface EvaluationRequest {
  tenantId: string;
  userId: string;
  action: string;
  resourceType: string;
  resourceId: string | null;
  context?: {
    ipAddress?: string;
    at?: Date;
    resourceAttributes?: Record<string, string | number | boolean>;
    userAttributes?: Record<string, string | number | boolean>;
  };
}

export interface EvaluationResult {
  decision: Decision;
  reason: string;
  matchedRule?: string;
  trace?: import('./advanced').EvaluationTrace;
}

export interface EffectivePermission {
  action: string;
  resourceType: string;
  effect: Effect;
  source: string;
  roleId?: string;
}
