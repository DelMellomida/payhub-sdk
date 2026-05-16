import { describe, expect, it, vi } from 'vitest';
import { decodePaymentId } from '@payhub/core';
import { PayMongoAdapter } from './adapter.js';

describe('PayMongoAdapter', () => {
  const mockFetch = vi.fn();

  beforeEach(() => {
    mockFetch.mockReset();
  });

  it('creates payment and returns encoded id', async () => {
    mockFetch.mockResolvedValueOnce({
      ok: true,
      json: async () => ({
        data: {
          id: 'link_test123',
          type: 'link',
          attributes: {
            amount: 10000,
            currency: 'PHP',
            status: 'pending',
            checkout_url: 'https://checkout.paymongo.com/l/test',
            created_at: 1710000000,
            updated_at: 1710000000,
          },
        },
      }),
    });

    const adapter = new PayMongoAdapter({
      secretKey: 'sk_test',
      fetch: mockFetch,
    });

    const result = await adapter.createPayment({
      amount: 10000,
      description: 'Order 1',
      paymentMethods: ['gcash'],
    });

    expect(result.checkoutUrl).toContain('checkout');
    const decoded = decodePaymentId(result.id);
    expect(decoded.providerRef).toBe('link_test123');
  });

  it('gets payment by provider ref', async () => {
    mockFetch.mockResolvedValueOnce({
      ok: true,
      json: async () => ({
        data: {
          id: 'link_test123',
          attributes: {
            amount: 10000,
            currency: 'PHP',
            status: 'paid',
            created_at: 1710000000,
            updated_at: 1710000001,
          },
        },
      }),
    });

    const adapter = new PayMongoAdapter({ secretKey: 'sk_test', fetch: mockFetch });
    const result = await adapter.getPayment('link_test123');
    expect(result.status).toBe('paid');
  });
});
