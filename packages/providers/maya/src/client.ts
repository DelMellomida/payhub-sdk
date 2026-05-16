import type { Env } from '@payhub/core';

export interface MayaConfig {
  publicKey: string;
  secretKey: string;
  env?: Env;
  baseUrl?: string;
  fetch?: typeof fetch;
}

const BASE_URLS: Record<Env, string> = {
  sandbox: 'https://pg-sandbox.paymaya.com',
  live: 'https://pg.maya.ph',
};

export class MayaClient {
  private readonly publicKey: string;
  private readonly secretKey: string;
  private readonly baseUrl: string;
  private readonly fetchFn: typeof fetch;

  constructor(config: MayaConfig) {
    this.publicKey = config.publicKey;
    this.secretKey = config.secretKey;
    this.baseUrl = config.baseUrl ?? BASE_URLS[config.env ?? 'sandbox'];
    this.fetchFn = config.fetch ?? fetch;
  }

  private authHeader(): string {
    const token = Buffer.from(`${this.publicKey}:${this.secretKey}`).toString('base64');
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

    const json = (await res.json().catch(() => ({}))) as Record<string, unknown>;

    if (!res.ok) {
      const message =
        (json.message as string) ??
        (json.error as string) ??
        (Array.isArray(json.errors) ? (json.errors[0] as { message?: string })?.message : undefined) ??
        res.statusText;
      throw { status: res.status, message, code: json.code as string | undefined };
    }

    return json as T;
  }

  createCheckout(body: Record<string, unknown>) {
    return this.request<MayaCheckoutResponse>('POST', '/checkout/v1/checkouts', body);
  }

  getCheckout(checkoutId: string) {
    return this.request<MayaCheckoutResponse>('GET', `/checkout/v1/checkouts/${checkoutId}`);
  }

  createDynamicQr(body: Record<string, unknown>) {
    return this.request<MayaQrResponse>('POST', '/payments/v1/qr/payments', body);
  }
}

export interface MayaCheckoutResponse {
  checkoutId: string;
  redirectUrl: string;
  paymentStatus?: string;
  totalAmount?: { value: number; currency: string };
  requestReferenceNumber?: string;
}

export interface MayaQrResponse {
  paymentId: string;
  qrCodeBody: string;
  redirectUrl?: string;
}
