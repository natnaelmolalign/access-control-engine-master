import { EvaluationEngine } from '../../../src/services/EvaluationEngine';
import { baseRequest, ctx, rolePerm, roles, assignment, userAlice } from '../../helpers/fixtures';

describe('EvaluationEngine trace', () => {
  const engine = new EvaluationEngine();

  it('returns ordered trace steps on deny', () => {
    const result = engine.evaluateWithTrace(baseRequest(), ctx({}));
    expect(result.trace?.steps.length).toBeGreaterThan(0);
    expect(result.trace?.finalDecision).toBe('deny');
    expect(result.trace?.steps[0].stage).toBe('tenant_guard');
  });

  it('includes constraint step when violated', () => {
    const result = engine.evaluateWithTrace(
      baseRequest(),
      ctx({
        roles,
        roleAssignments: [
          assignment(userAlice.id, 'role-viewer'),
          assignment(userAlice.id, 'role-editor'),
        ],
        rolePermissions: [
          rolePerm('role-viewer', 'read', 'invoice', 'grant'),
          rolePerm('role-editor', 'read', 'invoice', 'grant'),
        ],
        constraints: [
          {
            id: 'c1',
            tenantId: 'tenant-a',
            constraintType: 'mutually_exclusive_roles',
            config: { groups: [['role-viewer', 'role-editor']] },
            active: true,
          },
        ],
      })
    );
    expect(result.decision).toBe('deny');
    expect(result.trace?.steps.some((s) => s.stage === 'constraints')).toBe(true);
  });
});
