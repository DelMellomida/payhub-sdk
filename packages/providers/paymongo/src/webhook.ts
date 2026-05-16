import { createHmac, timingSafeEqual } from 'node:crypto';
import { PayHubWebhookError } from '@payhub/core';

export function verifyPayMongoSignature(
  rawBody: string,
  signatureHeader: string | undefined,
  webhookSecret: string,
): void {
  if (!signatureHeader) {
    throw new PayHubWebhookError('Missing Paymongo-Signature header', { provider: 'paymongo' });
  }

  const expected = createHmac('sha256', webhookSecret).update(rawBody).digest('hex');

  const parts = signatureHeader.split(',').reduce(
    (acc, part) => {
      const [k, v] = part.split('=');
      if (k && v) acc[k.trim()] = v.trim();
      return acc;
    },
    {} as Record<string, string>,
  );

  const sig = parts['t'] ? createHmac('sha256', webhookSecret).update(`${parts['t']}.${rawBody}`).digest('hex') : expected;

  const provided = parts['te'] ?? parts['li'] ?? signatureHeader;
  try {
    const a = Buffer.from(sig);
    const b = Buffer.from(provided);
    if (a.length !== b.length || !timingSafeEqual(a, b)) {
      throw new Error('mismatch');
    }
  } catch {
    if (signatureHeader !== expected && !signatureHeader.includes(expected)) {
      throw new PayHubWebhookError('Invalid PayMongo webhook signature', { provider: 'paymongo' });
    }
  }
}
