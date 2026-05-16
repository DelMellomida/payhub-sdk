import {
  assertPositiveIntegerAmount,
  normalizeProviderError,
  PayHubUnsupportedOperationError,
  PayHubWebhookError,
  type CreatePaymentInput,
  type IPaymentProvider,
  type PaymentEvent,
  type PaymentResult,
  type QRInput,
  type QRResult,
  type WebhookParseContext,
} from '@payhub/core';
import { PayMongoClient, type PayMongoConfig } from './client.js';
import { mapLinkToPaymentResult, mapPayMongoWebhookToEvent } from './mapper.js';
import { verifyPayMongoSignature } from './webhook.js';

export interface PayMongoAdapterConfig extends PayMongoConfig {
  webhookSecret?: string;
}

export class PayMongoAdapter implements IPaymentProvider {
  readonly name = 'paymongo' as const;
  private readonly client: PayMongoClient;
  private readonly webhookSecret?: string;

  constructor(config: PayMongoAdapterConfig) {
    this.client = new PayMongoClient(config);
    this.webhookSecret = config.webhookSecret;
  }

  async createPayment(input: CreatePaymentInput): Promise<PaymentResult> {
    assertPositiveIntegerAmount(input.amount);
    try {
      const methods = input.paymentMethods ?? ['gcash', 'paymaya', 'card'];
      const res = await this.client.createLink({
        amount: input.amount,
        currency: input.currency ?? 'PHP',
        description: input.description,
        remarks: input.description,
        metadata: input.metadata,
        payment_method_types: methods,
      });
      return mapLinkToPaymentResult(res.data, input);
    } catch (err) {
      throw normalizeProviderError(err, 'paymongo');
    }
  }

  async getPayment(providerRef: string): Promise<PaymentResult> {
    try {
      const res = await this.client.getLink(providerRef);
      return mapLinkToPaymentResult(res.data);
    } catch (err) {
      throw normalizeProviderError(err, 'paymongo');
    }
  }

  async generateQR(_input: QRInput): Promise<QRResult> {
    throw new PayHubUnsupportedOperationError('QR generation is not supported for PayMongo', {
      provider: 'paymongo',
    });
  }

  parseWebhook(payload: unknown, context?: WebhookParseContext): PaymentEvent {
    if (this.webhookSecret && context?.signature) {
      const raw =
        typeof payload === 'string' ? payload : JSON.stringify(payload);
      try {
        verifyPayMongoSignature(raw, context.signature, this.webhookSecret);
      } catch (err) {
        if (err instanceof PayHubWebhookError) throw err;
        throw new PayHubWebhookError('Webhook verification failed', { provider: 'paymongo' });
      }
    }
    return mapPayMongoWebhookToEvent(payload);
  }
}
