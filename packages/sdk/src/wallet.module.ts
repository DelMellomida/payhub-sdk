import type { BalanceResult, ProviderName } from '@payhub/core';
import type { ProviderRegistry } from './registry.js';

export class WalletModule {
  constructor(private readonly registry: ProviderRegistry) {}

  async balance(options: { provider: ProviderName }): Promise<BalanceResult | null> {
    const adapter = this.registry.get(options.provider);
    if (!adapter.getBalance) {
      return null;
    }
    return adapter.getBalance();
  }
}
