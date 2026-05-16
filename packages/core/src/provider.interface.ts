import type {
  BalanceResult,
  CreatePaymentInput,
  PaymentEvent,
  PaymentResult,
  ProviderName,
  QRInput,
  QRResult,
  WebhookParseContext,
} from './types.js';

export interface IPaymentProvider {
  readonly name: ProviderName;

  createPayment(input: CreatePaymentInput): Promise<PaymentResult>;
  getPayment(providerRef: string): Promise<PaymentResult>;
  generateQR?(input: QRInput): Promise<QRResult>;
  getBalance?(): Promise<BalanceResult>;
  parseWebhook(payload: unknown, context?: WebhookParseContext): PaymentEvent;
}
