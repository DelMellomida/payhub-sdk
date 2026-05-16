import { PayHub } from 'payhub-sdk';

const sdk = new PayHub({
  providers: {
    paymongo: { secretKey: process.env.PAYMONGO_SECRET_KEY ?? 'sk_test' },
  },
  defaultProvider: 'paymongo',
});

const payment = await sdk.pay.create({
  amount: 10000,
  description: 'Order #1',
  paymentMethods: ['gcash'],
});

console.log('Payment ID:', payment.id);
console.log('Checkout:', payment.checkoutUrl);
