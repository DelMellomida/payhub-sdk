import type { PayHubConfig } from './config.js';
import { validatePayHubConfig } from './config.js';
import { ProviderRegistry } from './registry.js';
import { PayModule } from './pay.module.js';
import { WalletModule } from './wallet.module.js';
import { WebhookModule } from './webhook.module.js';
import { BlockchainModule } from './blockchain.module.js';
import { runHealthcheck, type HealthcheckResult } from './healthcheck.js';

export class PayHub {
  public readonly pay: PayModule;
  public readonly wallet: WalletModule;
  public readonly webhooks: WebhookModule;
  public readonly blockchain: BlockchainModule;

  private readonly registry: ProviderRegistry;

  constructor(config: PayHubConfig) {
    validatePayHubConfig(config);
    this.registry = new ProviderRegistry(config);
    this.pay = new PayModule(this.registry);
    this.wallet = new WalletModule(this.registry);
    this.webhooks = new WebhookModule(this.registry);
    this.blockchain = new BlockchainModule(config.blockchain);
  }

  /** Live credential / connectivity check (calls provider APIs). */
  async healthcheck(): Promise<HealthcheckResult[]> {
    return runHealthcheck(this.registry, this.blockchain);
  }

  /** Register a third-party provider adapter. */
  registerProvider(adapter: Parameters<ProviderRegistry['register']>[0]): void {
    this.registry.register(adapter);
  }
}
