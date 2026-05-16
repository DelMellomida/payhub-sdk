import { describe, expect, it } from 'vitest';
import { assertPositiveIntegerAmount, formatPhpFromCentavos } from './currency.js';
import { PayHubPaymentError } from '../errors.js';

describe('currency utils', () => {
  it('formats PHP from centavos', () => {
    expect(formatPhpFromCentavos(10000)).toBe('100.00');
  });

  it('rejects float amounts', () => {
    expect(() => assertPositiveIntegerAmount(10.5)).toThrow(PayHubPaymentError);
  });
});
