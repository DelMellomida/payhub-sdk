import { describe, expect, it, vi } from 'vitest';
import { MayaAdapter } from './adapter.js';

describe('MayaAdapter', () => {
  it('creates checkout payment', async () => {
    const mockFetch = vi.fn().mockResolvedValueOnce({
      ok: true,
      json: async () => ({
        checkoutId: 'chk_abc',
        redirectUrl: 'https://payments.maya.ph/checkout/chk_abc',
        paymentStatus: 'PENDING',
        totalAmount: { value: 100, currency: 'PHP' },
      }),
    });

    const adapter = new MayaAdapter({
      publicKey: 'pk',
      secretKey: 'sk',
      fetch: mockFetch,
    });

    const result = await adapter.createPayment({ amount: 10000 });
    expect(result.provider).toBe('maya');
    expect(result.checkoutUrl).toContain('maya');
  });

  it('parses webhook with IP allowlist', () => {
    const adapter = new MayaAdapter({ publicKey: 'pk', secretKey: 'sk' });
    const event = adapter.parseWebhook(
      { id: 'wh1', paymentId: 'pay1', status: 'PAYMENT_SUCCESS', amount: 10000 },
      { clientIp: '13.229.160.234', allowedIps: ['13.229.160.234'] },
    );
    expect(event.type).toBe('payment.paid');
  });
});
