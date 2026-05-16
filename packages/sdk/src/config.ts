import { PayHubConfigError, type ProviderName } from '@payhub/core';
import type { GCashConfig } from '@payhub/provider-gcash';
import type { MayaConfig } from '@payhub/provider-maya';
import type { PayMongoAdapterConfig } from '@payhub/provider-paymongo';
import type { StellarConfig } from '@payhub/provider-stellar';

export interface PayHubProvidersConfig {
  gcash?: GCashConfig;
  maya?: MayaConfig;
  paymongo?: PayMongoAdapterConfig;
}

export interface PayHubBlockchainConfig {
  stellar?: StellarConfig;
}

export interface PayHubConfig {
  providers?: PayHubProvidersConfig;
  blockchain?: PayHubBlockchainConfig;
  defaultProvider?: ProviderName;
}

export function validatePayHubConfig(config: PayHubConfig): void {
  const providers = config.providers ?? {};
  const configured = (['gcash', 'maya', 'paymongo'] as const).filter((p) => providers[p]);

  if (config.defaultProvider && !providers[config.defaultProvider]) {
    throw new PayHubConfigError(
      `defaultProvider "${config.defaultProvider}" is not configured`,
    );
  }

  if (providers.paymongo?.secretKey !== undefined && !providers.paymongo.secretKey) {
    throw new PayHubConfigError('paymongo.secretKey is required when paymongo is configured');
  }

  if (providers.maya) {
    if (!providers.maya.publicKey || !providers.maya.secretKey) {
      throw new PayHubConfigError('maya.publicKey and maya.secretKey are required');
    }
  }

  if (providers.gcash) {
    if (!providers.gcash.clientId || !providers.gcash.clientSecret) {
      throw new PayHubConfigError('gcash.clientId and gcash.clientSecret are required');
    }
  }

  const hasFiat = configured.length > 0;
  if (!hasFiat) {
    throw new PayHubConfigError(
      'At least one fiat provider (paymongo, maya, or gcash) must be configured',
    );
  }
}
