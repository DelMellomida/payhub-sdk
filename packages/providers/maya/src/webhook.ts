import { MAYA_WEBHOOK_IPS, PayHubWebhookError } from '@payhub/core';
import type { Env, WebhookParseContext } from '@payhub/core';

export function verifyMayaWebhook(context: WebhookParseContext, env: Env = 'sandbox'): void {
  const allowed =
    context.allowedIps ?? (env === 'live' ? [...MAYA_WEBHOOK_IPS.live] : [...MAYA_WEBHOOK_IPS.sandbox]);

  if (!context.clientIp) {
    throw new PayHubWebhookError(
      'Maya webhooks require clientIp for IP allowlist verification (webhooks are not HMAC-signed)',
      { provider: 'maya' },
    );
  }

  if (!allowed.includes(context.clientIp)) {
    throw new PayHubWebhookError(`Maya webhook rejected: IP ${context.clientIp} not in allowlist`, {
      provider: 'maya',
    });
  }
}
