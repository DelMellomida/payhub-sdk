import {
  encodeTransferId,
  PayHubBlockchainError,
  PayHubConfigError,
  type BlockchainBalanceInput,
  type BlockchainBalanceResult,
  type BlockchainSendInput,
  type IBlockchainProvider,
  type TransferResult,
} from '@payhub/core';
import {
  Asset,
  BASE_FEE,
  Horizon,
  Keypair,
  Memo,
  Networks,
  Operation,
  TransactionBuilder,
} from '@stellar/stellar-sdk';

export interface StellarConfig {
  network: 'testnet' | 'mainnet';
  secretKey: string;
  horizonUrl?: string;
  /** Poll timeout when waitForConfirmation is true (ms) */
  confirmationTimeoutMs?: number;
}

const HORIZON_URLS: Record<'testnet' | 'mainnet', string> = {
  testnet: 'https://horizon-testnet.stellar.org',
  mainnet: 'https://horizon.stellar.org',
};

export class StellarAdapter implements IBlockchainProvider {
  readonly chain = 'stellar' as const;
  readonly network: 'testnet' | 'mainnet';
  private readonly keypair: Keypair;
  private readonly server: Horizon.Server;
  private readonly networkPassphrase: string;
  private readonly confirmationTimeoutMs: number;

  constructor(config: StellarConfig) {
    if (!config.secretKey) {
      throw new PayHubConfigError('Stellar secretKey is required', { provider: 'stellar' });
    }
    this.network = config.network;
    this.networkPassphrase =
      config.network === 'testnet' ? Networks.TESTNET : Networks.PUBLIC;
    this.keypair = Keypair.fromSecret(config.secretKey);
    this.server = new Horizon.Server(config.horizonUrl ?? HORIZON_URLS[config.network]);
    this.confirmationTimeoutMs = config.confirmationTimeoutMs ?? 60_000;
  }

  async send(input: BlockchainSendInput): Promise<TransferResult> {
    const assetCode = input.asset ?? 'XLM';
    const wait = input.waitForConfirmation !== false;
    let memo = input.memo;
    if (memo && memo.length > 28) {
      console.warn('[payhub] Stellar memo truncated to 28 characters');
      memo = memo.slice(0, 28);
    }

    try {
      const account = await this.server.loadAccount(this.keypair.publicKey());
      const asset =
        assetCode === 'XLM' ? Asset.native() : new Asset(assetCode, this.keypair.publicKey());

      const builder = new TransactionBuilder(account, {
        fee: BASE_FEE,
        networkPassphrase: this.networkPassphrase,
      }).addOperation(
        Operation.payment({
          destination: input.to,
          asset,
          amount: input.amount,
        }),
      );

      if (memo) {
        builder.addMemo(Memo.text(memo));
      }

      const tx = builder.setTimeout(30).build();
      tx.sign(this.keypair);

      const result = await this.server.submitTransaction(tx);
      const txHash = result.hash;
      const feePaid = Number((result as { fee_charged?: string }).fee_charged ?? BASE_FEE);

      if (!wait) {
        return {
          id: encodeTransferId(txHash),
          txHash,
          ledger: null,
          status: 'pending',
          amount: input.amount,
          asset: assetCode,
          fee: feePaid,
          createdAt: new Date().toISOString(),
        };
      }

      const confirmed = await this.pollTransaction(txHash);
      return confirmed;
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Stellar transaction failed';
      throw new PayHubBlockchainError(message, {
        providerCode: (err as { response?: { data?: { extras?: { result_codes?: unknown } } } })
          ?.response?.data?.extras?.result_codes
          ? JSON.stringify(
              (err as { response: { data: { extras: { result_codes: unknown } } } }).response.data
                .extras.result_codes,
            )
          : undefined,
      });
    }
  }

  private async pollTransaction(txHash: string): Promise<TransferResult> {
    const start = Date.now();
    while (Date.now() - start < this.confirmationTimeoutMs) {
      try {
        return await this.getTransfer(txHash);
      } catch {
        await new Promise((r) => setTimeout(r, 2000));
      }
    }
    throw new PayHubBlockchainError(`Transaction ${txHash} not confirmed within timeout`);
  }

  async getTransfer(txHash: string): Promise<TransferResult> {
    const tx = await this.server.transactions().transaction(txHash).call();
    const ledger = Number((tx as { ledger_attr?: number }).ledger_attr ?? 0) || null;
    const fee = Number(tx.fee_charged);
    if (!tx.successful) {
      return {
        id: encodeTransferId(txHash),
        txHash,
        ledger,
        status: 'failed',
        amount: '0',
        asset: 'XLM',
        fee,
        createdAt: new Date(tx.created_at).toISOString(),
      };
    }
    return {
      id: encodeTransferId(txHash),
      txHash,
      ledger,
      status: 'confirmed',
      amount: '0',
      asset: 'XLM',
      fee,
      createdAt: new Date(tx.created_at).toISOString(),
    };
  }

  async getBalance(input: BlockchainBalanceInput): Promise<BlockchainBalanceResult> {
    const address = input.address ?? this.keypair.publicKey();
    const assetCode = input.asset ?? 'XLM';
    try {
      const account = await this.server.accounts().accountId(address).call();
      if (assetCode === 'XLM') {
        const native = account.balances.find((b) => b.asset_type === 'native');
        return {
          amount: native?.balance ?? '0',
          asset: 'XLM',
          address,
        };
      }
      const bal = account.balances.find(
        (b) => 'asset_code' in b && b.asset_code === assetCode,
      );
      return {
        amount: (bal as { balance?: string })?.balance ?? '0',
        asset: assetCode,
        address,
      };
    } catch (err) {
      throw new PayHubBlockchainError(
        err instanceof Error ? err.message : 'Failed to fetch balance',
      );
    }
  }
}
