import { PayHubConfigError, type IPaymentProvider, type ProviderName } from '@payhub/core';
import { GCashAdapter } from '@payhub/provider-gcash';
import { MayaAdapter } from '@payhub/provider-maya';
import { PayMongoAdapter } from '@payhub/provider-paymongo';
import type { PayHubConfig } from './config.js';

export class ProviderRegistry {
  private readonly providers = new Map<ProviderName, IPaymentProvider>();
  private readonly defaultProvider: ProviderName;

  constructor(config: PayHubConfig) {
    const p = config.providers ?? {};
    if (p.paymongo) {
      this.providers.set('paymongo', new PayMongoAdapter(p.paymongo));
    }
    if (p.maya) {
      this.providers.set('maya', new MayaAdapter(p.maya));
    }
    if (p.gcash) {
      this.providers.set('gcash', new GCashAdapter(p.gcash));
    }

    const configured = [...this.providers.keys()];
    if (configured.length === 0) {
      throw new PayHubConfigError('No fiat providers configured');
    }

    this.defaultProvider =
      config.defaultProvider && this.providers.has(config.defaultProvider)
        ? config.defaultProvider
        : configured[0]!;
  }

  register(adapter: IPaymentProvider): void {
    this.providers.set(adapter.name, adapter);
  }

  get(name?: ProviderName): IPaymentProvider {
    const key = name ?? this.defaultProvider;
    const adapter = this.providers.get(key);
    if (!adapter) {
      throw new PayHubConfigError(`Provider "${key}" is not configured`);
    }
    return adapter;
  }

  list(): ProviderName[] {
    return [...this.providers.keys()];
  }
}
