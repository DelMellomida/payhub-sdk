import { describe, expect, it } from 'vitest';
import { decodePaymentId, encodePaymentId } from './id.js';

describe('payment id codec', () => {
  it('round-trips paymongo ref', () => {
    const id = encodePaymentId('paymongo', 'link_abc123xyz');
    expect(id).toMatch(/^phb1_paymongo_/);
    const decoded = decodePaymentId(id);
    expect(decoded).toEqual({ provider: 'paymongo', providerRef: 'link_abc123xyz' });
  });

  it('round-trips maya ref', () => {
    const id = encodePaymentId('maya', 'paymaya-checkout-id-99');
    const decoded = decodePaymentId(id);
    expect(decoded.providerRef).toBe('paymaya-checkout-id-99');
  });

  it('rejects invalid id', () => {
    expect(() => decodePaymentId('phb_invalid')).toThrow();
  });
});
