import {
  assertPositiveIntegerAmount,
  normalizeProviderError,
  type BalanceResult,
  type CreatePaymentInput,
  type IPaymentProvider,
  type PaymentEvent,
  type PaymentResult,
  type QRInput,
  type QRResult,
  type WebhookParseContext,
} from '@payhub/core';
import QRCode from 'qrcode';
import { MayaClient, type MayaConfig } from './client.js';
import { mapCheckoutToPaymentResult, mapMayaWebhookToEvent } from './mapper.js';
import { verifyMayaWebhook } from './webhook.js';

export class MayaAdapter implements IPaymentProvider {
  readonly name = 'maya' as const;
  private readonly client: MayaClient;
  private readonly env: MayaConfig['env'];

  constructor(config: MayaConfig) {
    this.client = new MayaClient(config);
    this.env = config.env ?? 'sandbox';
  }

  async createPayment(input: CreatePaymentInput): Promise<PaymentResult> {
    assertPositiveIntegerAmount(input.amount);
    try {
      const body = {
        totalAmount: {
          value: input.amount / 100,
          currency: input.currency ?? 'PHP',
        },
        requestReferenceNumber: `phb-${Date.now()}`,
        redirectUrl: input.redirectUrl,
        metadata: input.metadata,
      };
      const res = await this.client.createCheckout(body);
      return mapCheckoutToPaymentResult(res, input);
    } catch (err) {
      throw normalizeProviderError(err, 'maya');
    }
  }

  async getPayment(providerRef: string): Promise<PaymentResult> {
    try {
      const res = await this.client.getCheckout(providerRef);
      return mapCheckoutToPaymentResult(res);
    } catch (err) {
      throw normalizeProviderError(err, 'maya');
    }
  }

  async generateQR(input: QRInput): Promise<QRResult> {
    assertPositiveIntegerAmount(input.amount);
    try {
      const expiresIn = input.expiresIn ?? 300;
      const res = await this.client.createDynamicQr({
        totalAmount: {
          value: input.amount / 100,
          currency: input.currency ?? 'PHP',
        },
        validityPeriod: expiresIn,
      });
      const rawString = res.qrCodeBody;
      const image = await QRCode.toDataURL(rawString, { type: 'image/png' });
      const base64 = image.replace(/^data:image\/png;base64,/, '');
      return {
        image: base64,
        rawString,
        expiresAt: new Date(Date.now() + expiresIn * 1000).toISOString(),
      };
    } catch (err) {
      throw normalizeProviderError(err, 'maya');
    }
  }

  async getBalance(): Promise<BalanceResult> {
    return {
      amount: 0,
      currency: 'PHP',
      provider: 'maya',
      updatedAt: new Date().toISOString(),
    };
  }

  parseWebhook(payload: unknown, context?: WebhookParseContext): PaymentEvent {
    verifyMayaWebhook(context ?? {}, this.env);
    return mapMayaWebhookToEvent(payload);
  }
}
