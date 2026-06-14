import { formatInTimeZone } from 'date-fns-tz';
import ipRangeCheck from 'ip-range-check';
import type { Policy, PolicyConditions } from '../types/domain';

export function isPolicyActive(policy: Policy, at: Date, tenantTimezone: string): boolean {
  if (!policy.active) {
    return false;
  }

  if (policy.startsAt && at < policy.startsAt) {
    return false;
  }

  if (policy.endsAt) {
    const endsAtInTenantTz = formatInTimeZone(policy.endsAt, tenantTimezone, "yyyy-MM-dd'T'HH:mm:ssXXX");
    const atInTenantTz = formatInTimeZone(at, tenantTimezone, "yyyy-MM-dd'T'HH:mm:ssXXX");
    if (atInTenantTz > endsAtInTenantTz) {
      return false;
    }
  }

  return true;
}

export function matchesTimeWindow(
  conditions: PolicyConditions,
  at: Date,
  tenantTimezone: string
): boolean {
  const window = conditions.timeWindow;
  if (!window) {
    return true;
  }

  const hourStr = formatInTimeZone(at, tenantTimezone, 'H');
  const hour = Number.parseInt(hourStr, 10);
  if (window.startHour <= window.endHour) {
    return hour >= window.startHour && hour < window.endHour;
  }
  return hour >= window.startHour || hour < window.endHour;
}

export function matchesIpRange(conditions: PolicyConditions, ipAddress?: string): boolean {
  const ranges = conditions.ipRanges;
  if (!ranges || ranges.length === 0) {
    return true;
  }
  if (!ipAddress) {
    return false;
  }
  return ipRangeCheck(ipAddress, ranges);
}

export function matchesAttributes(
  required?: Record<string, string | number | boolean>,
  provided?: Record<string, string | number | boolean>
): boolean {
  if (!required || Object.keys(required).length === 0) {
    return true;
  }
  if (!provided) {
    return false;
  }
  return Object.entries(required).every(([key, value]) => provided[key] === value);
}

export function policyApplies(
  policy: Policy,
  action: string,
  resourceType: string,
  at: Date,
  tenantTimezone: string,
  context?: {
    ipAddress?: string;
    resourceAttributes?: Record<string, string | number | boolean>;
    userAttributes?: Record<string, string | number | boolean>;
  }
): boolean {
  if (policy.permissionAction !== action || policy.permissionResourceType !== resourceType) {
    return false;
  }
  if (!isPolicyActive(policy, at, tenantTimezone)) {
    return false;
  }
  const { conditions } = policy;
  if (!matchesTimeWindow(conditions, at, tenantTimezone)) {
    return false;
  }
  if (!matchesIpRange(conditions, context?.ipAddress)) {
    return false;
  }
  if (!matchesAttributes(conditions.resourceAttributes, context?.resourceAttributes)) {
    return false;
  }
  if (!matchesAttributes(conditions.userAttributes, context?.userAttributes)) {
    return false;
  }
  return true;
}
