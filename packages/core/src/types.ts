export type ProviderName = 'gcash' | 'maya' | 'paymongo';
export type PaymentStatus = 'pending' | 'paid' | 'failed' | 'expired';
export type TransferStatus = 'pending' | 'confirmed' | 'failed';
export type Env = 'sandbox' | 'live';

export interface RedirectUrl {
  success: string;
  failure: string;
}

export interface CreatePaymentInput {
  amount: number;
  currency?: string;
  description?: string;
  redirectUrl?: RedirectUrl;
  metadata?: Record<string, unknown>;
  /** PayMongo only: wallet methods e.g. ['gcash', 'maya', 'card'] */
  paymentMethods?: string[];
}

export interface PaymentResult {
  id: string;
  providerRef: string;
  provider: ProviderName;
  status: PaymentStatus;
  amount: number;
  currency: string;
  checkoutUrl: string | null;
  expiresAt: string | null;
  metadata: Record<string, unknown>;
  createdAt: string;
}

export interface QRInput {
  amount: number;
  currency?: string;
  expiresIn?: number;
}

export interface QRResult {
  image: string;
  rawString: string;
  expiresAt: string;
}

export interface BalanceResult {
  amount: number;
  currency: string;
  provider: ProviderName;
  updatedAt: string;
}

export interface PaymentEvent {
  id: string;
  type: 'payment.paid' | 'payment.failed' | 'payment.expired';
  paymentId: string;
  providerRef: string;
  provider: ProviderName;
  amount: number;
  currency: string;
  metadata: Record<string, unknown>;
  receivedAt: string;
  raw: unknown;
}

export interface TransferEvent {
  id: string;
  type: 'transfer.confirmed' | 'transfer.failed';
  transferId: string;
  txHash: string;
  provider: 'stellar';
  amount: string;
  asset: string;
  receivedAt: string;
  raw: unknown;
}

export interface TransferResult {
  id: string;
  txHash: string | null;
  ledger: number | null;
  status: TransferStatus;
  amount: string;
  asset: string;
  fee: number;
  createdAt: string;
}

export interface BlockchainSendInput {
  to: string;
  amount: string;
  asset?: string;
  memo?: string;
  waitForConfirmation?: boolean;
}

export interface BlockchainBalanceInput {
  address?: string;
  asset?: string;
}

export interface BlockchainBalanceResult {
  amount: string;
  asset: string;
  address: string;
}

export interface WebhookParseContext {
  signature?: string;
  allowedIps?: string[];
  clientIp?: string;
}

export const MAYA_WEBHOOK_IPS = {
  sandbox: ['13.229.160.234', '3.1.199.75'],
  live: ['18.138.50.235', '3.1.207.200'],
} as const;
