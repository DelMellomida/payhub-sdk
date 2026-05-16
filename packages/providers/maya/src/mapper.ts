import { encodePaymentId } from '@payhub/core';
import type { CreatePaymentInput, PaymentEvent, PaymentResult, PaymentStatus } from '@payhub/core';
import type { MayaCheckoutResponse } from './client.js';

function mapMayaStatus(status?: string): PaymentStatus {
  const s = (status ?? '').toUpperCase();
  if (s === 'PAYMENT_SUCCESS' || s === 'COMPLETED' || s === 'SUCCESS') return 'paid';
  if (s === 'PAYMENT_FAILED' || s === 'FAILED') return 'failed';
  if (s === 'EXPIRED') return 'expired';
  return 'pending';
}

export function mapCheckoutToPaymentResult(
  data: MayaCheckoutResponse,
  input?: CreatePaymentInput,
): PaymentResult {
  const providerRef = data.checkoutId;
  const amount = data.totalAmount?.value ?? input?.amount ?? 0;
  return {
    id: encodePaymentId('maya', providerRef),
    providerRef,
    provider: 'maya',
    status: mapMayaStatus(data.paymentStatus),
    amount: Math.round(amount * 100),
    currency: data.totalAmount?.currency ?? input?.currency ?? 'PHP',
    checkoutUrl: data.redirectUrl ?? null,
    expiresAt: null,
    metadata: { requestReferenceNumber: data.requestReferenceNumber, ...input?.metadata },
    createdAt: new Date().toISOString(),
  };
}

export function mapMayaWebhookToEvent(payload: unknown): PaymentEvent {
  const body = payload as {
    id?: string;
    status?: string;
    paymentId?: string;
    amount?: number;
    currency?: string;
    metadata?: Record<string, unknown>;
  };

  const providerRef = body.paymentId ?? body.id ?? 'unknown';
  let type: PaymentEvent['type'] = 'payment.paid';
  const status = (body.status ?? '').toUpperCase();
  if (status.includes('FAIL')) type = 'payment.failed';
  if (status.includes('EXPIR')) type = 'payment.expired';

  return {
    id: `evt_maya_${providerRef}_${Date.now()}`,
    type,
    paymentId: encodePaymentId('maya', providerRef),
    providerRef,
    provider: 'maya',
    amount: body.amount ?? 0,
    currency: body.currency ?? 'PHP',
    metadata: body.metadata ?? {},
    receivedAt: new Date().toISOString(),
    raw: payload,
  };
}
