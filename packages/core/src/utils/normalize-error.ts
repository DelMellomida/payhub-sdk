import {
  PayHubConfigError,
  PayHubNetworkError,
  PayHubPaymentError,
} from '../errors.js';
import type { ProviderName } from '../types.js';

export interface ProviderHttpError {
  status: number;
  message: string;
  code?: string;
}

export function normalizeProviderError(
  err: unknown,
  provider: ProviderName,
): PayHubConfigError | PayHubPaymentError | PayHubNetworkError {
  if (err instanceof PayHubConfigError || err instanceof PayHubPaymentError || err instanceof PayHubNetworkError) {
    return err;
  }

  const http = err as ProviderHttpError;
  if (typeof http?.status === 'number') {
    const opts = { provider, providerCode: http.code, httpStatus: http.status };
    if (http.status === 401 || http.status === 403) {
      return new PayHubConfigError(http.message || 'Invalid credentials', opts);
    }
    if (http.status === 402 || http.status === 422) {
      return new PayHubPaymentError(http.message || 'Payment failed', opts);
    }
    if (http.status === 429 || http.status >= 500) {
      return new PayHubNetworkError(http.message || 'Provider unavailable', opts);
    }
    return new PayHubPaymentError(http.message || 'Request failed', opts);
  }

  if (err instanceof Error) {
    return new PayHubNetworkError(err.message, { provider });
  }

  return new PayHubNetworkError('Unknown provider error', { provider });
}
