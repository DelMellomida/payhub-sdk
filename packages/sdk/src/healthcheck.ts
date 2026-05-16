import type { ProviderRegistry } from './registry.js';
import type { BlockchainModule } from './blockchain.module.js';

export interface HealthcheckResult {
  provider: string;
  ok: boolean;
  message?: string;
}

export async function runHealthcheck(
  registry: ProviderRegistry,
  blockchain?: BlockchainModule,
): Promise<HealthcheckResult[]> {
  const results: HealthcheckResult[] = [];

  for (const name of registry.list()) {
    try {
      const adapter = registry.get(name);
      if (adapter.getBalance) {
        await adapter.getBalance();
      }
      results.push({ provider: name, ok: true });
    } catch (err) {
      results.push({
        provider: name,
        ok: false,
        message: err instanceof Error ? err.message : 'Unknown error',
      });
    }
  }

  if (blockchain) {
    try {
      await blockchain.balance({});
      results.push({ provider: 'stellar', ok: true });
    } catch (err) {
      results.push({
        provider: 'stellar',
        ok: false,
        message: err instanceof Error ? err.message : 'Unknown error',
      });
    }
  }

  return results;
}
