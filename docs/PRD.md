# Product Requirements Document (PRD)
## PayHub SDK — Unified Payment SDK

**Version:** 1.0 (MVP)
**Status:** Draft
**Date:** May 2026
**Audience:** Engineering, Developer Relations, QA

---

## 1. Overview

PayHub SDK is a developer-facing product that provides a unified API to interact with GCash, Maya, PayMongo, and Stellar. It ships as two packages (`payhub-sdk` on npm, `payhub-sdk` on PyPI) and follows an adapter pattern — a shared core interface with swappable provider implementations.

---

## 2. User Personas

### Persona A — Full-Stack Web Developer ("Marco")
- Builds e-commerce and SaaS apps on Node.js + React
- Has previously integrated Stripe; familiar with webhook-driven payment flows
- Pain point: Needs GCash + Maya support for PH customers but doesn't want two separate integrations
- Goal: Drop in one SDK, configure two providers, move on

### Persona B — Python Backend Developer ("Riz")
- Builds APIs in FastAPI or Django
- Handles disbursements and financial reporting
- Pain point: No Python-native PH payment library exists
- Goal: pip install and call a payment function without reading 4 provider docs

### Persona C — Web3-Curious Developer ("Sam")
- Building a remittance or cross-border fintech app
- Wants Stellar for settlement but still needs GCash for last-mile cash-in
- Pain point: Stellar SDK and fiat SDKs have nothing in common
- Goal: One SDK that handles both rails

---

## 3. MVP Feature Requirements

### 3.1 SDK Initialization

```typescript
// TypeScript
import { PayHub } from 'payhub-sdk';

const sdk = new PayHub({
  providers: {
    gcash: { clientId: '...', clientSecret: '...', env: 'sandbox' },
    maya: { publicKey: '...', secretKey: '...', env: 'sandbox' },
    paymongo: { secretKey: '...', env: 'live' },
  },
  blockchain: {
    stellar: { network: 'testnet', secretKey: '...' },
  },
  defaultProvider: 'paymongo',
});
```

**Requirements:**
- `PayHub` constructor accepts a config object with optional `providers` and `blockchain` keys
- Each provider config is **schema-validated at instantiation** (required fields, formats); does not call provider APIs at construct time
- Optional `sdk.healthcheck()` performs live credential verification against configured providers
- Invalid or missing required config fields throw `PayHubConfigError` at instantiation
- `env` field accepts `'sandbox'` or `'live'`; defaults to `'sandbox'`
- `defaultProvider` must refer to a configured provider; otherwise throws

**GCash paths (glossary):**
- **PayMongo GCash rail:** `provider: 'paymongo'` with `paymentMethods: ['gcash']` — uses PayMongo Payment Intent API
- **Direct GCash adapter:** `provider: 'gcash'` — requires partnership credentials; stub until available

---

### 3.2 Create Payment (One-Time)

```typescript
const payment = await sdk.pay.create({
  amount: 10000,        // in centavos (₱100.00)
  currency: 'PHP',
  description: 'Order #1234',
  redirectUrl: {
    success: 'https://myapp.com/success',
    failure: 'https://myapp.com/failure',
  },
  provider: 'gcash',    // optional; overrides defaultProvider
  metadata: { orderId: '1234' },
});

// payment.id         — unified payment ID (payhub-generated)
// payment.providerRef — provider's native payment/transaction ID
// payment.checkoutUrl — redirect user here to complete payment
// payment.status      — 'pending' | 'paid' | 'failed' | 'expired'
// payment.expiresAt   — ISO 8601 timestamp
```

**Requirements:**
- `amount` must be a positive integer (centavos); reject floats
- `currency` defaults to `'PHP'`; Stellar payments use `'XLM'` or anchor asset code
- `checkoutUrl` returned for redirect-based flows (GCash, Maya); `null` for direct-charge flows (PayMongo card)
- Unified `payment.id` is a **stateless encoded ID** (`phb1_{provider}_{base64url(providerRef)}`), separate from `providerRef`; no PayHub server or merchant DB required for `pay.get()`
- Provider errors are caught and re-thrown as `PayHubPaymentError` with normalized fields

---

### 3.3 Get Payment Status

```typescript
const payment = await sdk.pay.get('phb_abc123');
// Returns same PaymentResult shape as create()
```

**Requirements:**
- Accepts payhub unified ID (`phb1_...`)
- Decodes provider and `providerRef` from the encoded ID (see Architecture §3.4)
- Must not require the caller to know which provider was used or persist a mapping table

---

### 3.4 QR Code Generation

```typescript
const qr = await sdk.pay.qr({
  amount: 10000,
  currency: 'PHP',
  provider: 'maya',   // 'gcash' | 'maya'
  expiresIn: 300,     // seconds; default 300
});

// qr.image     — base64 PNG of the QR code
// qr.rawString — raw QR string (for custom rendering)
// qr.expiresAt — ISO 8601
```

**Requirements:**
- QR generation is only valid for `gcash` and `maya` providers
- Calling with `provider: 'paymongo'` throws `PayHubUnsupportedOperationError`
- `rawString` follows QR Ph standard (EMVCo-based)
- Image returned as base64 PNG, no external image hosting dependency

---

### 3.5 Wallet Balance Inquiry

```typescript
const balance = await sdk.wallet.balance({ provider: 'maya' });

// balance.amount    — integer (centavos)
// balance.currency  — 'PHP'
// balance.provider  — 'maya'
// balance.updatedAt — ISO 8601
```

**Requirements:**
- Supported for Maya and GCash (where API allows)
- Returns `null` for providers that don't support balance inquiry rather than throwing
- Stellar balance uses `sdk.blockchain.balance()` — not this method

---

### 3.6 Blockchain — Stellar Transfers

```typescript
const transfer = await sdk.blockchain.send({
  to: 'GABCD...XLM_ADDRESS',
  amount: '10.5',       // string to avoid float precision loss
  asset: 'XLM',         // or Stellar anchor asset code e.g. 'USDC'
  memo: 'Order #1234',  // optional; max 28 chars
});

// transfer.id          — payhub unified ID (phb_...)
// transfer.txHash      — Stellar transaction hash
// transfer.ledger      — ledger number confirmed on
// transfer.status      — 'pending' | 'confirmed' | 'failed'
// transfer.fee         — fee in stroops
```

```typescript
const balance = await sdk.blockchain.balance({
  address: 'GABCD...XLM_ADDRESS', // optional; uses configured keypair if omitted
  asset: 'XLM',
});
```

**Requirements:**
- Amount is a string to prevent IEEE 754 issues
- Stellar operations are under `sdk.blockchain.*`, not `sdk.pay.*`
- Memo is truncated to 28 characters with a warning if exceeded (Stellar limit)
- Network (`testnet` / `mainnet`) is set at init time, not per-call
- `txHash` is only populated after ledger confirmation; `status: 'pending'` while waiting

---

### 3.7 Webhook Normalization

All **fiat** provider webhooks normalize to a single `PaymentEvent` schema. **Stellar** ledger confirmations use `TransferEvent` (see §3.6) — not `PaymentEvent`.

```typescript
interface PaymentEvent {
  id: string;              // payhub event ID
  type: 'payment.paid' | 'payment.failed' | 'payment.expired';
  paymentId: string;       // payhub unified payment ID
  providerRef: string;     // provider's native ID
  provider: 'gcash' | 'maya' | 'paymongo';
  amount: number;          // centavos / stroops
  currency: string;
  metadata: Record<string, unknown>;
  receivedAt: string;      // ISO 8601
  raw: unknown;            // original provider payload (for debugging)
}
```

```typescript
// Express.js example
app.post('/webhooks/payhub', (req, res) => {
  const event = sdk.webhooks.parse(req.body, {
    provider: 'paymongo',
    signature: req.headers['paymongo-signature'],
  });
  // event is a normalized PaymentEvent
});
```

**Requirements:**
- **PayMongo / GCash (direct):** HMAC-SHA256 signature validation via `signature` option
- **Maya:** Webhooks are **not HMAC-signed**; use `allowedIps` option with Maya sandbox/production IPs; HTTPS required
- Invalid or tampered webhooks throw `PayHubWebhookError`
- `raw` field always preserves the original payload for debugging
- Document duplicate webhook handling (dedupe on `event.id`)
- Stellar: use `sdk.blockchain.getTransfer(txHash)` or `TransferEvent` — no fiat `PaymentEvent` for chain confirmations

```typescript
interface TransferEvent {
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

---

## 4. Error Model

All errors extend `PayHubError`:

| Class | When thrown |
|-------|------------|
| `PayHubConfigError` | Invalid or missing SDK configuration |
| `PayHubPaymentError` | Payment creation/retrieval failed at provider |
| `PayHubWebhookError` | Webhook signature invalid or payload malformed |
| `PayHubUnsupportedOperationError` | Operation not supported by selected provider |
| `PayHubNetworkError` | HTTP failure or timeout communicating with provider |
| `PayHubBlockchainError` | Stellar-specific errors (insufficient balance, bad address) |

Every error includes:
- `message` — human-readable description
- `provider` — which provider caused the error
- `providerCode` — raw error code from provider (e.g. `"INSUFFICIENT_BALANCE"`)
- `httpStatus` — HTTP status if applicable

---

## 5. Non-Functional Requirements

| Requirement | Target |
|-------------|--------|
| TypeScript strict mode | Enabled; no `any` in public API |
| Test coverage | ≥ 80% (unit + integration with mocked providers) |
| Bundle size (npm) | `@payhub/core` + fiat providers < 50KB gzipped combined; `@payhub/provider-stellar` optional peer dep with separate budget |
| Latency overhead | SDK adds < 5ms overhead vs. raw HTTP call |
| Node.js support | v18 LTS and above |
| Python support | 3.10 and above |
| Environments | Works in Node.js, Deno, Cloudflare Workers, browser (limited) |
| Docs | Full API reference + quickstart per provider |

---

## 6. Out of Scope for MVP

- Idempotency key management (post-MVP)
- Automatic retry with exponential backoff (post-MVP)
- CLI tool for provider credential validation (post-MVP)
- React hooks / UI components (post-MVP)
- Subscription / recurring billing (post-MVP)
