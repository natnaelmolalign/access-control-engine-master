import { resolveRoleConflicts } from '../../../src/utils/conflictUtils';

describe('conflictUtils', () => {
  it('returns deny when any role denies even if others grant', () => {
    const effect = resolveRoleConflicts([
      { roleId: 'a', effect: 'grant', priority: 5 },
      { roleId: 'b', effect: 'grant', priority: 10 },
      { roleId: 'c', effect: 'deny', priority: 1 },
    ]);
    expect(effect).toBe('deny');
  });

  it('returns grant when all entries grant', () => {
    const effect = resolveRoleConflicts([
      { roleId: 'a', effect: 'grant', priority: 5 },
      { roleId: 'b', effect: 'grant', priority: 10 },
    ]);
    expect(effect).toBe('grant');
  });
});
