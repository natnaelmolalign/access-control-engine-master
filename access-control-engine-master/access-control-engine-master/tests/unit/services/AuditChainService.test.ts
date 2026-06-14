import { AuditChainService } from '../../../src/services/AuditChainService';
import type { IAdvancedRepository } from '../../../src/repositories/interfaces';

describe('AuditChainService', () => {
  const fakeAdvanced: IAdvancedRepository = {
    getCacheVersion: async () => 0,
    bumpCacheVersion: async () => 1,
    listConstraints: async () => [],
    listActiveDelegations: async () => [],
    getSnapshot: async () => null,
    getLastAuditChecksum: async () => null,
  };

  const chain = new AuditChainService(fakeAdvanced);

  it('produces deterministic checksums linked to previous', () => {
    const first = chain.computeChecksum({ event: 'a' }, null);
    const second = chain.computeChecksum({ event: 'b' }, first);
    expect(first).not.toEqual(second);
    expect(chain.computeChecksum({ event: 'b' }, first)).toEqual(second);
  });
});
