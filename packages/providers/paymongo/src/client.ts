import type { Env } from '@payhub/core';

export interface PayMongoConfig {
  secretKey: string;
  env?: Env;
  /** Override API base (for tests) */
  baseUrl?: string;
  fetch?: typeof fetch;
}

const BASE_URLS: Record<Env, string> = {
  sandbox: 'https://api.paymongo.com/v1',
  live: 'https://api.paymongo.com/v1',
};

export class PayMongoClient {
  private readonly secretKey: string;
  private readonly baseUrl: string;
  private readonly fetchFn: typeof fetch;

  constructor(config: PayMongoConfig) {
    this.secretKey = config.secretKey;
    this.baseUrl = config.baseUrl ?? BASE_URLS[config.env ?? 'sandbox'];
    this.fetchFn = config.fetch ?? fetch;
  }

  private authHeader(): string {
    const token = Buffer.from(`${this.secretKey}:`).toString('base64');
    return `Basic ${token}`;
  }

  async request<T>(method: string, path: string, body?: unknown): Promise<T> {
    const res = await this.fetchFn(`${this.baseUrl}${path}`, {
      method,
      headers: {
        Authorization: this.authHeader(),
        'Content-Type': 'application/json',
        Accept: 'application/json',
      },
      body: body ? JSON.stringify(body) : undefined,
    });

    const json = (await res.json().catch(() => ({}))) as {
      data?: unknown;
      errors?: Array<{ detail?: string; code?: string }>;
    };

    if (!res.ok) {
      const detail = json.errors?.[0]?.detail ?? res.statusText;
      const code = json.errors?.[0]?.code;
      throw { status: res.status, message: detail, code };
    }

    return json as T;
  }

  async createLink(attributes: Record<string, unknown>) {
    return this.request<{ data: PayMongoLinkResource }>('POST', '/links', {
      data: { attributes },
    });
  }

  async getLink(id: string) {
    return this.request<{ data: PayMongoLinkResource }>('GET', `/links/${id}`);
  }
}

export interface PayMongoLinkResource {
  id: string;
  type: string;
  attributes: {
    amount: number;
    currency: string;
    status: string;
    description?: string;
    checkout_url?: string;
    metadata?: Record<string, unknown>;
    created_at: number;
    updated_at: number;
  };
}
