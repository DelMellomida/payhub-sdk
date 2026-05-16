import type { PaymentEvent, ProviderName, WebhookParseContext } from '@payhub/core';
import type { ProviderRegistry } from './registry.js';

export interface WebhookParseOptions extends WebhookParseContext {
  provider: ProviderName;
}

export class WebhookModule {
  constructor(private readonly registry: ProviderRegistry) {}

  parse(payload: unknown, options: WebhookParseOptions): PaymentEvent {
    const adapter = this.registry.get(options.provider);
    return adapter.parseWebhook(payload, options);
  }
}
