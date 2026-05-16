import { PayHubPaymentError } from '../errors.js';
import type { ProviderName } from '../types.js';

export const PAYHUB_ID_VERSION = 'phb1';

const PROVIDERS: ProviderName[] = ['gcash', 'maya', 'paymongo'];

export function encodePaymentId(provider: ProviderName, providerRef: string): string {
  if (!providerRef) {
    throw new PayHubPaymentError('providerRef is required to encode payment ID');
  }
  const encoded = Buffer.from(providerRef, 'utf8').toString('base64url');
  return `${PAYHUB_ID_VERSION}_${provider}_${encoded}`;
}

export function decodePaymentId(id: string): { provider: ProviderName; providerRef: string } {
  if (!id.startsWith(`${PAYHUB_ID_VERSION}_`)) {
    throw new PayHubPaymentError(`Invalid PayHub payment ID: ${id}`, {
      providerCode: 'INVALID_PAYMENT_ID',
    });
  }
  const rest = id.slice(PAYHUB_ID_VERSION.length + 1);
  const underscore = rest.indexOf('_');
  if (underscore <= 0) {
    throw new PayHubPaymentError(`Invalid PayHub payment ID: ${id}`, {
      providerCode: 'INVALID_PAYMENT_ID',
    });
  }
  const provider = rest.slice(0, underscore) as ProviderName;
  if (!PROVIDERS.includes(provider)) {
    throw new PayHubPaymentError(`Unknown provider in payment ID: ${provider}`, {
      providerCode: 'INVALID_PAYMENT_ID',
    });
  }
  const encoded = rest.slice(underscore + 1);
  try {
    const providerRef = Buffer.from(encoded, 'base64url').toString('utf8');
    if (!providerRef) {
      throw new Error('empty ref');
    }
    return { provider, providerRef };
  } catch {
    throw new PayHubPaymentError(`Invalid PayHub payment ID: ${id}`, {
      providerCode: 'INVALID_PAYMENT_ID',
    });
  }
}

export function encodeTransferId(txHash: string): string {
  return `${PAYHUB_ID_VERSION}_stellar_${Buffer.from(txHash, 'utf8').toString('base64url')}`;
}
