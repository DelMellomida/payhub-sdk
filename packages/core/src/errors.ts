import type { ProviderName } from './types.js';

export class PayHubError extends Error {
  readonly provider?: ProviderName | 'stellar';
  readonly providerCode?: string;
  readonly httpStatus?: number;

  constructor(
    message: string,
    options?: {
      provider?: ProviderName | 'stellar';
      providerCode?: string;
      httpStatus?: number;
    },
  ) {
    super(message);
    this.name = 'PayHubError';
    this.provider = options?.provider;
    this.providerCode = options?.providerCode;
    this.httpStatus = options?.httpStatus;
  }
}

export class PayHubConfigError extends PayHubError {
  constructor(message: string, options?: { provider?: ProviderName | 'stellar' }) {
    super(message, options);
    this.name = 'PayHubConfigError';
  }
}

export class PayHubPaymentError extends PayHubError {
  constructor(
    message: string,
    options?: {
      provider?: ProviderName;
      providerCode?: string;
      httpStatus?: number;
    },
  ) {
    super(message, options);
    this.name = 'PayHubPaymentError';
  }
}

export class PayHubWebhookError extends PayHubError {
  constructor(message: string, options?: { provider?: ProviderName }) {
    super(message, options);
    this.name = 'PayHubWebhookError';
  }
}

export class PayHubUnsupportedOperationError extends PayHubError {
  constructor(message: string, options?: { provider?: ProviderName }) {
    super(message, options);
    this.name = 'PayHubUnsupportedOperationError';
  }
}

export class PayHubNetworkError extends PayHubError {
  constructor(
    message: string,
    options?: {
      provider?: ProviderName | 'stellar';
      providerCode?: string;
      httpStatus?: number;
    },
  ) {
    super(message, options);
    this.name = 'PayHubNetworkError';
  }
}

export class PayHubBlockchainError extends PayHubError {
  constructor(
    message: string,
    options?: {
      providerCode?: string;
      httpStatus?: number;
    },
  ) {
    super(message, { provider: 'stellar', ...options });
    this.name = 'PayHubBlockchainError';
  }
}
