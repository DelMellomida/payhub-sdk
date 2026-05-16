# Business Requirements Document (BRD)
## PayHub SDK — Unified Payment SDK for the Philippine Market & Blockchain

**Version:** 1.0 (MVP)
**Status:** Draft
**Date:** May 2026

---

## 1. Executive Summary

PayHub SDK is a unified payment developer toolkit that abstracts multiple Philippine payment providers (GCash, Maya, PayMongo) and the Stellar blockchain under a single, consistent API surface. The goal is to eliminate the integration burden developers face when supporting multiple payment rails — reducing time-to-market, cutting integration errors, and enabling apps to switch or combine providers without rewriting business logic.

---

## 2. Business Problem

### 2.1 Current Pain Points

- **Fragmented integrations:** Developers building PH-market applications must integrate GCash, Maya, and PayMongo separately — each with different SDKs, authentication models, webhook schemas, and error formats.
- **High switching cost:** Migrating between payment providers requires significant re-engineering, locking merchants into suboptimal providers.
- **Blockchain barrier:** Integrating Stellar for crypto payments requires a completely separate technical stack, making hybrid fiat+crypto flows prohibitively complex for most teams.
- **No standard error handling:** Each provider has its own error codes, making unified retry logic and user-facing error messages difficult to implement correctly.

### 2.2 Market Opportunity

- The Philippine digital payments market is growing rapidly, with GCash and Maya collectively serving over 90 million registered users.
- E-wallet penetration surpassed bank account penetration in the Philippines in 2023.
- Stellar's low-cost, fast settlement is gaining traction for remittances and cross-border PH payments.
- No existing unified SDK targets this specific combination of PH fiat providers + blockchain.

---

## 3. Business Objectives

| # | Objective | Success Metric |
|---|-----------|---------------|
| 1 | Reduce payment integration time for developers | Integration time < 1 day for first provider |
| 2 | Enable multi-provider support without code duplication | Single interface, provider switched via config |
| 3 | Support hybrid fiat + blockchain payment flows | Stellar transactions handled in same SDK |
| 4 | Reach JS and Python developer ecosystems | Published on npm and PyPI at launch |
| 5 | Build a community and extension ecosystem | Provider adapter interface open for 3rd-party contributors |

---

## 4. Stakeholders

| Role | Responsibility |
|------|---------------|
| SDK Engineering Team | Design, build, and maintain the SDK core and provider adapters |
| Developer Relations | Documentation, sample apps, community support |
| Business Development | Provider partnership agreements (GCash, Maya, PayMongo, Stellar) |
| End Merchants / Developers | Primary consumers of the SDK |
| Finance & Compliance | Ensure PCI-DSS and BSP regulatory alignment |

---

## 5. Scope

### 5.1 In Scope (MVP)

- Unified SDK supporting **GCash, Maya, PayMongo, Stellar**
- **GCash dual-path:** (1) GCash wallet payments via **PayMongo payment methods** at launch; (2) direct `@payhub/provider-gcash` adapter when partnership credentials are available (phase 1b / beta)
- Operations: **one-time payments, QR code generation, wallet balance inquiry**
- Published packages: **npm (TypeScript)** and **PyPI (Python)**
- Webhook normalization layer
- Unified error model
- Developer documentation site

### 5.2 Out of Scope (Post-MVP)

- Recurring billing / subscription management
- Payouts and disbursement flows
- Mobile SDKs (React Native, Flutter)
- Additional blockchain networks (Ethereum, Solana)
- Merchant dashboard UI
- Fraud detection or risk scoring

---

## 6. Business Rules

1. **Provider credentials** are never stored or transmitted through PayHub servers — the SDK operates client/server-side only.
2. **QR code generation** must comply with PH QR Ph standard (ISO 20022 aligned) for GCash and Maya.
3. **Stellar transactions** must be treated as a separate namespace to avoid misleading fiat-equivalent guarantees (e.g., finality, reversibility).
4. The SDK must remain **provider-agnostic at the interface level** — no provider-specific logic may leak into the core module.
5. All amounts must be handled in **smallest currency unit** (centavos for PHP, stroops for XLM) to avoid floating point errors.

---

## 7. Assumptions & Constraints

### Assumptions
- Developers using the SDK already hold valid merchant accounts with respective providers.
- PayMongo's API is the most REST-standard of the three PH providers and will serve as the baseline API design reference.
- Stellar Horizon API will be used (not Soroban smart contracts) for MVP.

### Constraints
- Most PH merchants access GCash through **licensed gateways** (e.g. PayMongo); a direct GCash merchant API requires partnership and is not publicly documented.
- GCash direct adapter does not have a publicly documented sandbox — built against staging credentials from partnership when available.
- Maya's API has rate limits that must be surfaced in the SDK error model.
- The SDK must not introduce any server-side infrastructure requirement — it must be usable in a pure serverless / edge environment.

---

## 8. Risk Register

| Risk | Likelihood | Impact | Mitigation |
|------|-----------|--------|------------|
| GCash API changes without notice | Medium | High | Version-pin adapter; monitor changelog |
| Provider rejects sandbox access for SDK testing | Medium | High | Use community-contributed test fixtures |
| Abstraction leaks for blockchain-specific flows | High | Medium | Explicit `blockchain` namespace; clear docs |
| npm/PyPI package name squatting | Low | High | Reserve package names immediately |
| BSP regulatory change affecting e-wallet APIs | Low | High | Compliance review per release |

---

## 9. Success Criteria

- [x] A developer can go from `npm install payhub-sdk` to a working PayMongo payment in under 60 minutes; GCash acceptance via PayMongo rail documented in quickstart.
- [x] PayMongo and Maya adapters fully working; Stellar optional package working on testnet; direct GCash adapter stub or beta when partnership credentials exist.
- [x] All fiat webhook events normalize to the same `PaymentEvent` schema; Stellar confirmations use `TransferEvent` under `sdk.blockchain`.
- [x] SDK packages versioned at 1.0.0 for npm and PyPI publish (`README` publish instructions).
- [x] Zero provider-specific types exposed in the public `core` API surface.
