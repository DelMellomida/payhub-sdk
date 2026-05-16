# Architecture Document
## PayHub SDK — Technical Architecture

**Version:** 1.0 (MVP)
**Status:** Draft
**Date:** May 2026
**Audience:** Engineering

---

## 1. Architecture Goals

| Goal | Description |
|------|-------------|
| **Provider isolation** | No provider-specific logic leaks into core or consumer code |
| **Tree-shakeable** | Unused provider adapters do not bloat bundles |
| **Isomorphic** | Runs in Node.js, Cloudflare Workers, and browser (where provider APIs allow CORS) |
| **Type-safe** | TypeScript strict mode; Python typed with `mypy` |
| **Single source of truth** | OpenAPI spec drives Python SDK generation |
| **Testable** | Every adapter is mockable; no hidden global state |

---

## 2. Repository Structure

```
payhub-sdk/
│
├── packages/
│   ├── core/                        # Shared types, interfaces, error model
│   │   ├── src/
│   │   │   ├── types.ts             # PaymentResult, PaymentEvent, BalanceResult, etc.
│   │   │   ├── errors.ts            # PayHubError hierarchy
│   │   │   ├── provider.interface.ts # IPaymentProvider contract
│   │   │   ├── blockchain.interface.ts # IBlockchainProvider contract
│   │   │   └── utils/
│   │   │       ├── currency.ts      # Amount/centavo helpers
│   │   │       └── id.ts            # payhub ID generation (phb_...)
│   │   └── package.json
│   │
│   ├── providers/
│   │   ├── gcash/
│   │   │   ├── src/
│   │   │   │   ├── adapter.ts       # Implements IPaymentProvider
│   │   │   │   ├── client.ts        # Raw HTTP calls to GCash API
│   │   │   │   ├── mapper.ts        # GCash response → PaymentResult
│   │   │   │   └── webhook.ts       # GCash webhook signature + normalization
│   │   │   └── package.json
│   │   │
│   │   ├── maya/
│   │   │   └── src/ ...             # Same structure
│   │   │
│   │   ├── paymongo/
│   │   │   └── src/ ...             # Same structure
│   │   │
│   │   └── stellar/
│   │       ├── src/
│   │       │   ├── adapter.ts       # Implements IBlockchainProvider
│   │       │   ├── horizon.ts       # Stellar Horizon API client
│   │       │   ├── mapper.ts        # Stellar operation → TransferResult
│   │       │   └── poller.ts        # Ledger confirmation polling
│   │       └── package.json
│   │
│   └── sdk/                         # Public entry point
│       ├── src/
│       │   ├── index.ts             # Exports PayHub class
│       │   ├── payhub.ts            # Orchestrator — composes all modules
│       │   ├── pay.module.ts        # sdk.pay.* methods
│       │   ├── wallet.module.ts     # sdk.wallet.* methods
│       │   ├── webhook.module.ts    # sdk.webhooks.* methods
│       │   └── blockchain.module.ts # sdk.blockchain.* methods
│       └── package.json
│
├── spec/
│   └── openapi.yaml                 # Source of truth for Python SDK generation
│
├── sdk-python/                      # Generated + curated Python package
│   ├── payhub/
│   │   ├── __init__.py
│   │   ├── client.py                # PayHub Python class
│   │   ├── providers/
│   │   │   ├── gcash.py
│   │   │   ├── maya.py
│   │   │   ├── paymongo.py
│   │   │   └── stellar.py
│   │   ├── models.py                # Pydantic models (PaymentResult, etc.)
│   │   └── errors.py
│   ├── tests/
│   └── pyproject.toml
│
├── docs/                            # Documentation site source
├── examples/                        # Reference apps (Node.js, Python, Next.js)
└── turbo.json                       # Turborepo build pipeline
```

---

## 3. Core Interfaces

### 3.1 `IPaymentProvider` (Fiat)

Every fiat provider adapter **must** implement this interface. No exceptions.

```typescript
// packages/core/src/provider.interface.ts

export interface IPaymentProvider {
  readonly name: ProviderName;

  createPayment(input: CreatePaymentInput): Promise<PaymentResult>;
  getPayment(providerRef: string): Promise<PaymentResult>;
  generateQR?(input: QRInput): Promise<QRResult>;       // optional capability
  getBalance?(): Promise<BalanceResult>;                 // optional capability
  parseWebhook(payload: unknown, signature?: string): PaymentEvent;
}
```

Providers declare capabilities via optional methods. The SDK checks capability at call time and throws `PayHubUnsupportedOperationError` if the provider doesn't implement the requested method.

### 3.2 `IBlockchainProvider` (Stellar)

```typescript
// packages/core/src/blockchain.interface.ts

export interface IBlockchainProvider {
  readonly network: 'testnet' | 'mainnet';
  readonly chain: 'stellar';

  send(input: BlockchainSendInput): Promise<TransferResult>;
  getBalance(input: BlockchainBalanceInput): Promise<BlockchainBalanceResult>;
  getTransfer(txHash: string): Promise<TransferResult>;
}
```

### 3.3 Unified Types

```typescript
// packages/core/src/types.ts

export type ProviderName = 'gcash' | 'maya' | 'paymongo';
export type PaymentStatus = 'pending' | 'paid' | 'failed' | 'expired';

export interface PaymentResult {
  id: string;                   // phb_...
  providerRef: string;          // Provider's native ID
  provider: ProviderName;
  status: PaymentStatus;
  amount: number;               // centavos
  currency: string;
  checkoutUrl: string | null;
  expiresAt: string | null;     // ISO 8601
  metadata: Record<string, unknown>;
  createdAt: string;            // ISO 8601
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
```

### 3.4 Stateless Payment IDs (`phb1_`)

Encoded IDs embed provider + `providerRef` so `pay.get()` works without merchant persistence or PayHub servers:

```
phb1_{provider}_{base64url(providerRef)}
```

Implemented in `packages/core/src/utils/id.ts`. `PayModule.get(id)` decodes → resolves adapter → `getPayment(providerRef)`.

---

## 4. SDK Orchestration Layer

```typescript
// packages/sdk/src/payhub.ts

export class PayHub {
  public readonly pay: PayModule;
  public readonly wallet: WalletModule;
  public readonly webhooks: WebhookModule;
  public readonly blockchain: BlockchainModule;

  private readonly registry: ProviderRegistry;

  constructor(config: PayHubConfig) {
    this.registry = new ProviderRegistry(config);
    this.pay = new PayModule(this.registry);
    this.wallet = new WalletModule(this.registry);
    this.webhooks = new WebhookModule(this.registry);
    this.blockchain = new BlockchainModule(config.blockchain);
  }
}
```

`ProviderRegistry` holds instantiated provider adapters and resolves the active provider per call, applying the `defaultProvider` fallback. Supports `register(adapter)` for third-party adapters.

---

## 5. Adapter Pattern — Per Provider

Each provider adapter follows the same internal structure:

```
adapter.ts   →  Public: implements IPaymentProvider
client.ts    →  Private: raw HTTP to provider API (fetch-based)
mapper.ts    →  Private: transforms provider response to PayHub types
webhook.ts   →  Private: validates signature, maps to PaymentEvent
```

### Example — PayMongo Adapter (condensed)

```typescript
// packages/providers/paymongo/src/adapter.ts

export class PayMongoAdapter implements IPaymentProvider {
  readonly name = 'paymongo' as const;
  private client: PayMongoClient;

  constructor(config: PayMongoConfig) {
    this.client = new PayMongoClient(config);
  }

  async createPayment(input: CreatePaymentInput): Promise<PaymentResult> {
    try {
      const raw = await this.client.createPaymentIntent({
        amount: input.amount,
        currency: input.currency ?? 'PHP',
        payment_method_allowed: ['gcash', 'maya', 'card'],
        metadata: input.metadata,
      });
      return mapPaymentIntentToResult(raw, input);
    } catch (err) {
      throw normalizeError(err, 'paymongo');
    }
  }

  parseWebhook(payload: unknown, signature?: string): PaymentEvent {
    verifyPayMongoSignature(payload, signature);
    return mapPayMongoWebhookToEvent(payload);
  }
}
```

---

## 6. Stellar Adapter — Special Considerations

Stellar requires different handling than fiat adapters:

```
┌─────────────────────────────────────────┐
│           sdk.blockchain.send()          │
└────────────────┬────────────────────────┘
                 │
     ┌───────────▼───────────┐
     │   StellarAdapter       │
     │  - builds Transaction  │
     │  - signs with keypair  │
     │  - submits to Horizon  │
     └───────────┬───────────┘
                 │
     ┌───────────▼───────────┐
     │   getTransfer(txHash)  │  ← caller polls when waitForConfirmation=false
     └───────────┬───────────┘
                 │
     ┌───────────▼───────────┐
     │   TransferResult       │
     └───────────────────────┘
```

**Key decisions:**
- Secret key is held in memory only; never serialized or logged
- **No implicit background poller** (serverless-safe)
- Default `send({ waitForConfirmation: true })` polls Horizon inline until confirmed or timeout (60s)
- `send({ waitForConfirmation: false })` returns immediately with `status: 'pending'` and `txHash`; use `getTransfer(txHash)` to poll
- Stellar confirmations use `TransferEvent`, not fiat `PaymentEvent`
- Published as optional `@payhub/provider-stellar` peer dependency

---

## 7. Error Normalization Flow

```
Provider throws / returns error
        │
        ▼
normalizeError(err, providerName)
        │
        ├── HTTP 401/403 → PayHubConfigError (bad credentials)
        ├── HTTP 402/422 → PayHubPaymentError (business logic error)
        ├── HTTP 429     → PayHubNetworkError (rate limit)
        ├── HTTP 5xx     → PayHubNetworkError (provider down)
        └── Network fail → PayHubNetworkError (timeout/DNS)
```

All errors carry:
```typescript
{
  name: 'PayHubPaymentError',
  message: 'Payment declined — insufficient balance',
  provider: 'gcash',
  providerCode: 'INSUFFICIENT_BALANCE',   // raw from provider
  httpStatus: 422,
  stack: '...'
}
```

---

## 8. Webhook Processing Flow

```
POST /webhooks/payhub
        │
        ▼
sdk.webhooks.parse(body, { provider, signature?, allowedIps? })
        │
        ├── 1. Resolve adapter by provider name
        ├── 2. adapter.parseWebhook(body, signature, context)
        │         ├── PayMongo/GCash: HMAC-SHA256
        │         ├── Maya: IP allowlist (no HMAC on webhooks)
        │         └── Throw PayHubWebhookError if invalid
        ├── 3. Map to normalized PaymentEvent
        └── 4. Return PaymentEvent to caller
```

---

## 9. Python SDK Generation Strategy

```
spec/openapi.yaml
      │
      ▼  openapi-generator (python-pydantic-v1)
      │
sdk-python/ (generated skeleton)
      │
      ▼  manual curation layer
      │   - Replace generated HTTP client with httpx (async-first)
      │   - Add Pydantic v2 models
      │   - Add webhook parsing logic (not generatable)
      │   - Add Stellar adapter (hand-written; no REST spec)
      │
payhub on PyPI
```

The Python SDK maintains **API parity** with the TypeScript SDK at the method level, with Pythonic naming conventions (`snake_case`, async via `asyncio`).

```python
# Python usage
from payhub import PayHub

sdk = PayHub(
    providers={"paymongo": {"secret_key": "...", "env": "live"}},
    blockchain={"stellar": {"network": "mainnet", "secret_key": "..."}},
)

payment = await sdk.pay.create(
    amount=10000,
    currency="PHP",
    provider="paymongo",
    redirect_url={"success": "https://...", "failure": "https://..."},
)
```

---

## 10. Build & Release Pipeline

```
Turborepo (monorepo orchestration)
│
├── build
│   ├── core → ESM + CJS bundles
│   ├── providers/* → ESM + CJS, tree-shakeable
│   └── sdk → ESM + CJS entry point
│
├── test
│   ├── unit (vitest) — mocked provider HTTP
│   └── integration (vitest) — sandbox credentials in CI secrets
│
├── lint (eslint + prettier)
├── typecheck (tsc --noEmit)
│
└── release
    ├── npm publish (payhub-sdk)
    └── python -m build → twine upload (payhub-sdk)
```

**Versioning:** Semver. All packages in the monorepo share the same version. A breaking change in any adapter bumps the major version of the entire SDK.

**Bundle size budgets:**

| Package | Target (gzipped) |
|---------|------------------|
| `@payhub/core` | < 15KB |
| `@payhub/provider-paymongo` + `@payhub/provider-maya` | < 35KB each (tree-shakeable) |
| `@payhub/provider-stellar` | Separate optional package (not counted in core budget) |

---

## 11. Security Considerations

| Area | Control |
|------|---------|
| Credential storage | Never stored by SDK; held in memory per instance |
| Webhook verification | PayMongo/GCash: HMAC-SHA256; Maya: IP allowlist + HTTPS |
| PCI scope | SDK does not store card data; merchants using PayMongo card flows retain their own PCI obligations |
| Secret key logging | Logger middleware strips fields named `secretKey`, `clientSecret`, `privateKey` |
| Stellar keypair | Never serialized; zeroized from memory after signing (best-effort in JS) |
| Dependency supply chain | Dependabot + npm audit in CI; minimal dependency philosophy |
| API key exposure in browser | Docs warn against using secret keys client-side; public-key-only operations flagged safe |

---

## 12. Provider API Reference Summary

| Provider | Auth Method | Sandbox Available | Webhook Verification |
|----------|------------|------------------|---------------------|
| GCash (direct) | OAuth 2.0 (client credentials) | Via partnership | HMAC-SHA256 (when available) |
| GCash (PayMongo rail) | PayMongo Secret Key | PayMongo sandbox | PayMongo HMAC |
| Maya | API Key (Basic Auth) | Public sandbox | IP allowlist (webhooks unsigned) |
| PayMongo | Secret Key (Basic Auth) | Public sandbox | HMAC-SHA256 |
| Stellar | Ed25519 keypair (self-signed tx) | Testnet (public) | Ledger-verified via Horizon |
