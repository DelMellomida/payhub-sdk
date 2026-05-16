import { encodePaymentId } from '@payhub/core';
import type { CreatePaymentInput, PaymentEvent, PaymentResult, PaymentStatus } from '@payhub/core';
import type { PayMongoLinkResource } from './client.js';

function mapStatus(status: string): PaymentStatus {
  const s = status.toLowerCase();
  if (s === 'paid' || s === 'succeeded') return 'paid';
  if (s === 'failed' || s === 'unpaid') return 'failed';
  if (s === 'expired') return 'expired';
  return 'pending';
}

export function mapLinkToPaymentResult(
  resource: PayMongoLinkResource,
  input?: CreatePaymentInput,
): PaymentResult {
  const attrs = resource.attributes;
  const providerRef = resource.id;
  return {
    id: encodePaymentId('paymongo', providerRef),
    providerRef,
    provider: 'paymongo',
    status: mapStatus(attrs.status),
    amount: attrs.amount,
    currency: attrs.currency ?? 'PHP',
    checkoutUrl: attrs.checkout_url ?? null,
    expiresAt: null,
    metadata: { ...attrs.metadata, ...input?.metadata },
    createdAt: new Date(attrs.created_at * 1000).toISOString(),
  };
}

export function mapPayMongoWebhookToEvent(payload: unknown): PaymentEvent {
  const body = payload as {
    data?: {
      id?: string;
      attributes?: {
        type?: string;
        data?: {
          id?: string;
          attributes?: {
            amount?: number;
            currency?: string;
            status?: string;
            metadata?: Record<string, unknown>;
          };
        };
      };
    };
  };

  const eventType = body.data?.attributes?.type ?? '';
  const inner = body.data?.attributes?.data;
  const providerRef = inner?.id ?? body.data?.id ?? 'unknown';
  const attrs = inner?.attributes;

  let type: PaymentEvent['type'] = 'payment.paid';
  if (eventType.includes('failed') || attrs?.status === 'failed') {
    type = 'payment.failed';
  } else if (eventType.includes('expired') || attrs?.status === 'expired') {
    type = 'payment.expired';
  }

  const amount = attrs?.amount ?? 0;
  const currency = attrs?.currency ?? 'PHP';

  return {
    id: `evt_${providerRef}_${Date.now()}`,
    type,
    paymentId: encodePaymentId('paymongo', providerRef),
    providerRef,
    provider: 'paymongo',
    amount,
    currency,
    metadata: attrs?.metadata ?? {},
    receivedAt: new Date().toISOString(),
    raw: payload,
  };
}
