import { describe, expect, it } from 'vitest';
import { Keypair } from '@stellar/stellar-sdk';
import { PayHubConfigError } from '@payhub/core';
import { StellarAdapter } from './adapter.js';

describe('StellarAdapter', () => {
  it('requires secret key', () => {
    expect(() => new StellarAdapter({ network: 'testnet', secretKey: '' })).toThrow(
      PayHubConfigError,
    );
  });

  it('constructs with valid keypair', () => {
    const secret = Keypair.random().secret();
    const adapter = new StellarAdapter({ network: 'testnet', secretKey: secret });
    expect(adapter.network).toBe('testnet');
    expect(adapter.chain).toBe('stellar');
  });
});
