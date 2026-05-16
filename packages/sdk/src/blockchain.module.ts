import { PayHubConfigError, type IBlockchainProvider } from '@payhub/core';
import type {
  BlockchainBalanceInput,
  BlockchainBalanceResult,
  BlockchainSendInput,
  TransferResult,
} from '@payhub/core';
import { StellarAdapter } from '@payhub/provider-stellar';
import type { PayHubBlockchainConfig } from './config.js';

export class BlockchainModule {
  private readonly stellar?: IBlockchainProvider;

  constructor(config?: PayHubBlockchainConfig) {
    if (config?.stellar) {
      this.stellar = new StellarAdapter(config.stellar);
    }
  }

  private requireStellar(): IBlockchainProvider {
    if (!this.stellar) {
      throw new PayHubConfigError('blockchain.stellar is not configured');
    }
    return this.stellar;
  }

  async send(input: BlockchainSendInput): Promise<TransferResult> {
    return this.requireStellar().send(input);
  }

  async balance(input: BlockchainBalanceInput = {}): Promise<BlockchainBalanceResult> {
    return this.requireStellar().getBalance(input);
  }

  async getTransfer(txHash: string): Promise<TransferResult> {
    return this.requireStellar().getTransfer(txHash);
  }
}
