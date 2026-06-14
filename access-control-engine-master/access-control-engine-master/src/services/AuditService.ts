import type { Decision, EvaluationResult } from '../types/domain';
import { getDb } from '../config/database';
import type { IAdvancedRepository } from '../repositories/interfaces';
import { AuditChainService } from './AuditChainService';

export interface AuditEntryInput {
  tenantId: string;
  eventType: string;
  actorUserId?: string | null;
  targetUserId?: string | null;
  resourceId?: string | null;
  action?: string | null;
  decision?: Decision | null;
  reason?: string | null;
  metadata?: Record<string, unknown>;
}

export class AuditService {
  private readonly chain: AuditChainService;
  private readonly advanced: IAdvancedRepository;

  constructor(advanced: IAdvancedRepository) {
    this.advanced = advanced;
    this.chain = new AuditChainService(advanced);
  }

  async append(entry: AuditEntryInput): Promise<void> {
    const db = getDb();
    const previous = await this.advanced.getLastAuditChecksum(entry.tenantId);
    const payload = {
      tenantId: entry.tenantId,
      eventType: entry.eventType,
      actorUserId: entry.actorUserId ?? null,
      targetUserId: entry.targetUserId ?? null,
      resourceId: entry.resourceId ?? null,
      action: entry.action ?? null,
      decision: entry.decision ?? null,
      reason: entry.reason ?? null,
      metadata: entry.metadata ?? {},
      createdAt: new Date().toISOString(),
    };

    const checksum = this.chain.computeChecksum(payload, previous);

    await db('audit_logs').insert({
      tenant_id: entry.tenantId,
      event_type: entry.eventType,
      actor_user_id: entry.actorUserId ?? null,
      target_user_id: entry.targetUserId ?? null,
      resource_id: entry.resourceId ?? null,
      action: entry.action ?? null,
      decision: entry.decision ?? null,
      reason: entry.reason ?? null,
      metadata: JSON.stringify(entry.metadata ?? {}),
      previous_checksum: previous,
      checksum,
    });
  }

  async logAccessDecision(
    tenantId: string,
    userId: string,
    action: string,
    resourceId: string | null,
    result: EvaluationResult
  ): Promise<void> {
    await this.append({
      tenantId,
      eventType: 'access_decision',
      actorUserId: userId,
      resourceId,
      action,
      decision: result.decision,
      reason: result.reason,
      metadata: { matchedRule: result.matchedRule, traceSteps: result.trace?.steps.length },
    });
  }
}
