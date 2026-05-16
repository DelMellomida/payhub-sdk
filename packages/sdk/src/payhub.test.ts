import { describe, expect, it, vi } from 'vitest';
import { PayHub } from './payhub.js';
import { decodePaymentId } from '@payhub/core';

describe('PayHub', () => {
  it('creates paymongo payment with encoded id', async () => {
    const linkPayload = {
      ok: true,
      json: async () => ({
        data: {
          id: 'link_xyz',
          attributes: {
            amount: 5000,
            currency: 'PHP',
            status: 'pending',
            checkout_url: 'https://checkout.paymongo.com/l/xyz',
            created_at: 1710000000,
            updated_at: 1710000000,
          },
        },
      }),
    };
    const mockFetch = vi
      .fn()
      .mockResolvedValueOnce(linkPayload)
      .mockResolvedValueOnce({
        ...linkPayload,
        json: async () => ({
          data: {
            id: 'link_xyz',
            attributes: {
              amount: 5000,
              currency: 'PHP',
              status: 'paid',
              checkout_url: 'https://checkout.paymongo.com/l/xyz',
              created_at: 1710000000,
              updated_at: 1710000001,
            },
          },
        }),
      });

    const sdk = new PayHub({
      providers: {
        paymongo: { secretKey: 'sk_test', fetch: mockFetch },
      },
      defaultProvider: 'paymongo',
    });

    const payment = await sdk.pay.create({
      amount: 5000,
      paymentMethods: ['gcash'],
    });

    const decoded = decodePaymentId(payment.id);
    expect(decoded.provider).toBe('paymongo');

    const fetched = await sdk.pay.get(payment.id);
    expect(mockFetch).toHaveBeenCalledTimes(2);
    expect(fetched.id).toBe(payment.id);
  });

  it('validates config at construction', () => {
    expect(
      () =>
        new PayHub({
          providers: { paymongo: { secretKey: '' } },
          defaultProvider: 'paymongo',
        }),
    ).toThrow();
  });
});
