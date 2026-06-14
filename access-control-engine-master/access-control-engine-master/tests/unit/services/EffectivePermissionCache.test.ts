import { EffectivePermissionCache } from '../../../src/services/EffectivePermissionCache';

describe('EffectivePermissionCache', () => {
  it('invalidates entries when version changes', () => {
    const cache = new EffectivePermissionCache(600_000);
    cache.set('t', 'u', 1, [{ action: 'read', resourceType: 'invoice', effect: 'grant', source: 'test' }]);
    expect(cache.get('t', 'u', 1)).toHaveLength(1);
    expect(cache.get('t', 'u', 2)).toBeNull();
    cache.invalidateTenant('t');
    expect(cache.get('t', 'u', 1)).toBeNull();
  });
});
