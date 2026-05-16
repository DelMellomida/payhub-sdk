import type {
  BlockchainBalanceInput,
  BlockchainBalanceResult,
  BlockchainSendInput,
  TransferResult,
} from './types.js';

export interface IBlockchainProvider {
  readonly network: 'testnet' | 'mainnet';
  readonly chain: 'stellar';

  send(input: BlockchainSendInput): Promise<TransferResult>;
  getBalance(input: BlockchainBalanceInput): Promise<BlockchainBalanceResult>;
  getTransfer(txHash: string): Promise<TransferResult>;
}
