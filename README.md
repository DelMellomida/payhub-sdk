# PayHub SDK

Unified Philippine payments (GCash, Maya, PayMongo) and Stellar blockchain for Node.js and Python.

## Install

```bash
npm install payhub-sdk
# or
pip install payhub-sdk
```

## Quickstart

```typescript
import { PayHub } from 'payhub-sdk';

const sdk = new PayHub({
  providers: {
    paymongo: { secretKey: process.env.PAYMONGO_SECRET_KEY! },
  },
  defaultProvider: 'paymongo',
});

const payment = await sdk.pay.create({
  amount: 10000, // ₱100.00 in centavos
  paymentMethods: ['gcash'],
});

console.log(payment.checkoutUrl);
const status = await sdk.pay.get(payment.id);
```

## Features

- **Stateless payment IDs** (`phb1_...`) — `pay.get()` without a merchant mapping table
- **PayMongo GCash rail** — accept GCash via PayMongo at launch
- **Direct GCash adapter** — stub until partnership (`gcash.enabled: true`)
- **Maya** — checkout, QRPh, IP-allowlist webhooks
- **Stellar** — optional `@payhub/provider-stellar` / `sdk.blockchain`

## Monorepo packages

| Package | Description |
|---------|-------------|
| `payhub-sdk` | Main entry |
| `@payhub/core` | Types, errors, ID codec |
| `@payhub/provider-paymongo` | PayMongo adapter |
| `@payhub/provider-maya` | Maya adapter |
| `@payhub/provider-gcash` | Direct GCash (partnership-gated) |
| `@payhub/provider-stellar` | Stellar adapter |

## Development

```bash
npm install
cp .env.example .env   # add sandbox API keys
npm run build
npm run test
```

## Publish

```bash
npm publish -w payhub-sdk --access public
cd sdk-python && python -m build && twine upload dist/*
```

See [docs/README.md](docs/README.md), [BRD.md](BRD.md), [PRD.md](PRD.md), and [ARCHITECTURE.md](ARCHITECTURE.md).

## License

MIT
