import { PayHubPaymentError } from '../errors.js';

/** Validate amount is a positive integer (centavos). */
export function assertPositiveIntegerAmount(amount: number, field = 'amount'): void {
  if (!Number.isInteger(amount) || amount <= 0) {
    throw new PayHubPaymentError(`${field} must be a positive integer (centavos)`, {
      providerCode: 'INVALID_AMOUNT',
    });
  }
}

export function formatPhpFromCentavos(centavos: number): string {
  return (centavos / 100).toFixed(2);
}
