import type { AttributeContext } from '../types/advanced';
import type { EvaluationRequest } from '../types/domain';
import { formatInTimeZone } from 'date-fns-tz';

export type AttributeProvider = (
  request: EvaluationRequest,
  stored: Partial<AttributeContext>
) => Partial<AttributeContext>;

export class AttributeProviderRegistry {
  private readonly providers: AttributeProvider[] = [];

  register(provider: AttributeProvider): void {
    this.providers.push(provider);
  }

  build(
    request: EvaluationRequest,
    stored: Partial<AttributeContext>,
    tenantTimezone: string
  ): AttributeContext {
    let merged: AttributeContext = {
      user: { ...stored.user },
      resource: { ...stored.resource },
      environment: {
        ...stored.environment,
        hour: Number(formatInTimeZone(request.context?.at ?? new Date(), tenantTimezone, 'H')),
        ip: request.context?.ipAddress ?? '',
      },
    };

    for (const provider of this.providers) {
      const patch = provider(request, merged);
      merged = {
        user: { ...merged.user, ...patch.user },
        resource: { ...merged.resource, ...patch.resource },
        environment: { ...merged.environment, ...patch.environment },
      };
    }

    if (request.context?.userAttributes) {
      merged.user = { ...merged.user, ...request.context.userAttributes };
    }
    if (request.context?.resourceAttributes) {
      merged.resource = { ...merged.resource, ...request.context.resourceAttributes };
    }

    return merged;
  }
}

export function createDefaultAttributeRegistry(): AttributeProviderRegistry {
  const registry = new AttributeProviderRegistry();
  registry.register((_req, stored) => stored);
  return registry;
}
