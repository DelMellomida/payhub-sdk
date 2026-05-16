import {
  assertPositiveIntegerAmount,
  decodePaymentId,
  PayHubUnsupportedOperationError,
  type CreatePaymentInput,
  type PaymentResult,
  type ProviderName,
  type QRInput,
  type QRResult,
} from '@payhub/core';
import type { ProviderRegistry } from './registry.js';

export interface PayCreateInput extends CreatePaymentInput {
  provider?: ProviderName;
}

export interface PayQrInput extends QRInput {
  provider: 'gcash' | 'maya';
}

export class PayModule {
  constructor(private readonly registry: ProviderRegistry) {}

  async create(input: PayCreateInput): Promise<PaymentResult> {
    assertPositiveIntegerAmount(input.amount);
    const provider = input.provider ?? this.registry.get().name;
    const adapter = this.registry.get(provider);
    return adapter.createPayment(input);
  }

  async get(paymentId: string): Promise<PaymentResult> {
    const { provider, providerRef } = decodePaymentId(paymentId);
    const adapter = this.registry.get(provider);
    return adapter.getPayment(providerRef);
  }

  async qr(input: PayQrInput): Promise<QRResult> {
    if (input.provider === 'paymongo' as never) {
      throw new PayHubUnsupportedOperationError('QR is not supported for paymongo');
    }
    const adapter = this.registry.get(input.provider);
    if (!adapter.generateQR) {
      throw new PayHubUnsupportedOperationError(
        `Provider ${input.provider} does not support QR generation`,
        { provider: input.provider },
      );
    }
    return adapter.generateQR(input);
  }
}
