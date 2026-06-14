import { PolicyDslEvaluator } from '../../../src/dsl/evaluator';
import { PolicyDslParser } from '../../../src/dsl/parser';

describe('Policy DSL', () => {
  const evaluator = new PolicyDslEvaluator();

  it('parses and evaluates equality and logical and', () => {
    expect(
      evaluator.evaluate('user.department == "finance" && env.hour >= 9', {
        user: { department: 'finance' },
        resource: {},
        environment: { hour: 10 },
      })
    ).toBe(true);
  });

  it('evaluates negation', () => {
    expect(
      evaluator.evaluate('!user.blocked', {
        user: { blocked: false },
        resource: {},
        environment: {},
      })
    ).toBe(true);
  });

  it('rejects invalid syntax', () => {
    const parser = new PolicyDslParser();
    expect(() => parser.parse('user.department ==')).toThrow();
  });
});
