import {
  PayHubConfigError,
  PayHubUnsupportedOperationError,
  type CreatePaymentInput,
  type IPaymentProvider,
  type PaymentEvent,
  type PaymentResult,
  type QRInput,
  type QRResult,
  type WebhookParseContext,
} from '@payhub/core';

export interface GCashConfig {
  clientId: string;
  clientSecret: string;
  env?: 'sandbox' | 'live';
  /** Set true when partnership API credentials are available */
  enabled?: boolean;
}

/**
 * Direct GCash merchant API adapter.
 * MVP: stub unless `enabled: true` and partnership credentials are configured.
 * For GCash wallet payments today, use PayMongo with paymentMethods: ['gcash'].
 */
export class GCashAdapter implements IPaymentProvider {
  readonly name = 'gcash' as const;
  private readonly enabled: boolean;

  constructor(config: GCashConfig) {
    this.enabled = config.enabled === true;
    if (!config.clientId || !config.clientSecret) {
      throw new PayHubConfigError('GCash clientId and clientSecret are required', {
        provider: 'gcash',
      });
    }
    if (!this.enabled) {
      // Config valid but adapter inactive until partnership
    }
  }

  private assertEnabled(): void {
    if (!this.enabled) {
      throw new PayHubConfigError(
        'Direct GCash adapter is not enabled. Use PayMongo with paymentMethods: ["gcash"] for GCash wallet payments, or set gcash.enabled: true when partnership credentials are available.',
        { provider: 'gcash' },
      );
    }
  }

  async createPayment(_input: CreatePaymentInput): Promise<PaymentResult> {
    this.assertEnabled();
    throw new PayHubUnsupportedOperationError('Direct GCash API not yet implemented', {
      provider: 'gcash',
    });
  }

  async getPayment(_providerRef: string): Promise<PaymentResult> {
    this.assertEnabled();
    throw new PayHubUnsupportedOperationError('Direct GCash API not yet implemented', {
      provider: 'gcash',
    });
  }

  async generateQR(_input: QRInput): Promise<QRResult> {
    this.assertEnabled();
    throw new PayHubUnsupportedOperationError('Direct GCash API not yet implemented', {
      provider: 'gcash',
    });
  }

  parseWebhook(_payload: unknown, _context?: WebhookParseContext): PaymentEvent {
    this.assertEnabled();
    throw new PayHubUnsupportedOperationError('Direct GCash webhooks not yet implemented', {
      provider: 'gcash',
    });
  }
}
