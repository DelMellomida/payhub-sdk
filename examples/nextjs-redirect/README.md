# Next.js redirect flow

Use `payhub-sdk` in a Route Handler:

```typescript
import { PayHub } from 'payhub-sdk';
import { NextResponse } from 'next/server';

const sdk = new PayHub({
  providers: { paymongo: { secretKey: process.env.PAYMONGO_SECRET_KEY! } },
});

export async function POST() {
  const payment = await sdk.pay.create({ amount: 10000, paymentMethods: ['gcash'] });
  return NextResponse.redirect(payment.checkoutUrl!);
}
```
