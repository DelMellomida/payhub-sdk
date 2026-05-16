# PayHub SDK Documentation

## Quickstart — PayMongo (includes GCash rail)

```typescript
import { PayHub } from 'payhub-sdk';

const sdk = new PayHub({
  providers: { paymongo: { secretKey: process.env.PAYMONGO_SECRET_KEY! } },
  defaultProvider: 'paymongo',
});

const payment = await sdk.pay.create({
  amount: 10000,
  paymentMethods: ['gcash'],
});
```

Redirect the customer to `payment.checkoutUrl`.

## GCash dual-path

| Path | Config | When |
|------|--------|------|
| PayMongo rail | `provider: 'paymongo'`, `paymentMethods: ['gcash']` | MVP default |
| Direct GCash | `providers.gcash` with `enabled: true` | Partnership credentials |

## Maya webhooks

Maya webhooks are **not HMAC-signed**. Pass the request IP:

```typescript
sdk.webhooks.parse(body, {
  provider: 'maya',
  clientIp: req.ip,
});
```

Sandbox IPs: `13.229.160.234`, `3.1.199.75`.

## Stellar (optional)

```typescript
const sdk = new PayHub({
  providers: { paymongo: { secretKey: '...' } },
  blockchain: { stellar: { network: 'testnet', secretKey: 'S...' } },
});

await sdk.blockchain.send({
  to: 'G...',
  amount: '10',
  waitForConfirmation: false,
});
```

## Security

- Never expose secret keys in browser clients.
- Merchants using card flows retain their own PCI obligations.
