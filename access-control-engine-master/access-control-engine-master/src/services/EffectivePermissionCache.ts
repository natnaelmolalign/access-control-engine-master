import type { EffectivePermission } from '../types/domain';

interface CacheEntry {
  version: number;
  permissions: EffectivePermission[];
  computedAt: number;
}

export class EffectivePermissionCache {
  private readonly store = new Map<string, CacheEntry>();
  private readonly ttlMs: number;

  constructor(ttlMs = 60_000) {
    this.ttlMs = ttlMs;
  }

  private key(tenantId: string, userId: string): string {
    return `${tenantId}:${userId}`;
  }

  get(tenantId: string, userId: string, version: number): EffectivePermission[] | null {
    const entry = this.store.get(this.key(tenantId, userId));
    if (!entry || entry.version !== version) {
      return null;
    }
    if (Date.now() - entry.computedAt > this.ttlMs) {
      this.store.delete(this.key(tenantId, userId));
      return null;
    }
    return entry.permissions;
  }

  set(tenantId: string, userId: string, version: number, permissions: EffectivePermission[]): void {
    this.store.set(this.key(tenantId, userId), {
      version,
      permissions,
      computedAt: Date.now(),
    });
  }

  invalidateTenant(tenantId: string): void {
    for (const key of this.store.keys()) {
      if (key.startsWith(`${tenantId}:`)) {
        this.store.delete(key);
      }
    }
  }
}
