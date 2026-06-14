import type { Effect, EffectivePermission } from '../types/domain';

export function permissionKey(action: string, resourceType: string): string {
  return `${resourceType}:${action}`;
}

export function matchesPermission(
  permission: EffectivePermission,
  action: string,
  resourceType: string
): boolean {
  return permission.action === action && permission.resourceType === resourceType;
}

export function pickStrongestEffect(effects: Effect[]): Effect | null {
  if (effects.includes('deny')) {
    return 'deny';
  }
  if (effects.includes('grant')) {
    return 'grant';
  }
  return null;
}

export function hasExplicitDeny(permissions: EffectivePermission[], action: string, resourceType: string): boolean {
  return permissions.some(
    (p) => matchesPermission(p, action, resourceType) && p.effect === 'deny'
  );
}

export function hasExplicitGrant(permissions: EffectivePermission[], action: string, resourceType: string): boolean {
  return permissions.some(
    (p) => matchesPermission(p, action, resourceType) && p.effect === 'grant'
  );
}
