import type { BatchEvaluationItem, BatchEvaluationResult } from '../types/advanced';
import type { EvaluationRequest } from '../types/domain';
import { EvaluationEngine, type EvaluationContext } from './EvaluationEngine';

export class BatchEvaluationService {
  private readonly engine = new EvaluationEngine();
  private readonly maxItems = 100;
  private readonly concurrency = 8;

  async evaluate(
    base: Omit<EvaluationRequest, 'action' | 'resourceType' | 'resourceId'>,
    ctx: EvaluationContext,
    items: BatchEvaluationItem[]
  ): Promise<BatchEvaluationResult[]> {
    if (items.length > this.maxItems) {
      throw new Error(`Batch size exceeds maximum of ${this.maxItems}`);
    }

    const results: BatchEvaluationResult[] = new Array(items.length);
    let index = 0;

    const worker = async (): Promise<void> => {
      while (true) {
        const i = index;
        index += 1;
        if (i >= items.length) {
          return;
        }
        const item = items[i];
        const outcome = this.engine.evaluate(
          {
            ...base,
            action: item.action,
            resourceType: item.resourceType,
            resourceId: item.resourceId ?? null,
          },
          ctx
        );
        results[i] = {
          id: item.id,
          decision: outcome.decision,
          reason: outcome.reason,
        };
      }
    };

    const workers = Array.from({ length: Math.min(this.concurrency, items.length) }, () => worker());
    await Promise.all(workers);
    return results;
  }
}
