import { isPolicyActive, matchesTimeWindow, policyApplies } from '../../../src/utils/policyUtils';
import { policy } from '../../helpers/fixtures';

describe('policyUtils', () => {
  it('evaluates expiry using tenant timezone', () => {
    const endsAt = new Date('2024-06-01T03:59:59.000Z');
    const active = isPolicyActive(
      policy({ endsAt, active: true }),
      new Date('2024-06-01T04:30:00.000Z'),
      'America/New_York'
    );
    expect(active).toBe(false);
  });

  it('matches business-hour window in tenant timezone', () => {
    const at = new Date('2024-01-15T14:00:00.000Z');
    expect(matchesTimeWindow({ timeWindow: { startHour: 9, endHour: 17 } }, at, 'America/New_York')).toBe(true);
  });

  it('applies policy when action and resource type match', () => {
    const p = policy();
    expect(
      policyApplies(p, 'read', 'invoice', new Date('2024-01-15T15:00:00.000Z'), 'America/New_York', {})
    ).toBe(true);
  });
});
