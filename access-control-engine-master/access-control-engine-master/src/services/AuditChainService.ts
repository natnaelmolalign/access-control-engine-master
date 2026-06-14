import { createHash } from 'crypto';
import { getDb } from '../config/database';
import type { IAdvancedRepository } from '../repositories/interfaces';

export interface ChainVerificationResult {
  valid: boolean;
  entriesChecked: number;
  firstInvalidId?: string;
  message: string;
}

export class AuditChainService {
  constructor(private readonly advanced: IAdvancedRepository) {}

  computeChecksum(payload: Record<string, unknown>, previousChecksum: string | null): string {
    const base = JSON.stringify({ previousChecksum, payload });
    return createHash('sha256').update(base).digest('hex');
  }

  async verify(tenantId: string): Promise<ChainVerificationResult> {
    const rows = await getDb()('audit_logs')
      .where({ tenant_id: tenantId })
      .orderBy('created_at', 'asc');

    let previous: string | null = null;
    let count = 0;

    for (const row of rows) {
      count += 1;
      const payload = {
        tenantId: row.tenant_id,
        eventType: row.event_type,
        actorUserId: row.actor_user_id,
        targetUserId: row.target_user_id,
        resourceId: row.resource_id,
        action: row.action,
        decision: row.decision,
        reason: row.reason,
        metadata: row.metadata,
        createdAt: row.created_at,
      };
      const expected = this.computeChecksum(payload, previous);
      const stored = String(row.checksum);
      const storedPrevious = row.previous_checksum ? String(row.previous_checksum) : null;

      if (storedPrevious !== previous || stored !== expected) {
        return {
          valid: false,
          entriesChecked: count,
          firstInvalidId: String(row.id),
          message: 'Checksum mismatch in audit chain',
        };
      }
      previous = stored;
    }

    return {
      valid: true,
      entriesChecked: count,
      message: count === 0 ? 'No audit entries' : 'Audit chain intact',
    };
  }
}
