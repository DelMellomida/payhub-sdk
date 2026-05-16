import { describe, expect, it } from 'vitest';
import { PayHubConfigError } from '@payhub/core';
import { GCashAdapter } from './adapter.js';

describe('GCashAdapter stub', () => {
  it('throws when not enabled', async () => {
    const adapter = new GCashAdapter({
      clientId: 'id',
      clientSecret: 'secret',
      enabled: false,
    });
    await expect(adapter.createPayment({ amount: 100 })).rejects.toBeInstanceOf(PayHubConfigError);
  });
});
