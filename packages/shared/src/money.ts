// Money is always a whole number in the smallest unit: feninga for KM, cents for EUR.
// Decimal numbers are never used, because they lose precision.

/** 1 EUR = 1.95583 KM, written as a whole number of 1/100000 KM. */
const EUR_RATE = 195_583;
const EUR_RATE_SCALE = 100_000;

function assertWholeAmount(value: number): void {
  if (!Number.isSafeInteger(value) || value < 0) {
    throw new RangeError(`Amount must be a whole number, zero or more. Got: ${value}`);
  }
}

/** Converts euro cents to feninga with the fixed rate. Half a fening rounds up. */
export function eurCentsToFeninga(cents: number): number {
  assertWholeAmount(cents);
  const scaled = cents * EUR_RATE + EUR_RATE_SCALE / 2;
  assertWholeAmount(scaled); // too large to calculate exactly
  return (scaled - (scaled % EUR_RATE_SCALE)) / EUR_RATE_SCALE;
}

/** 1250 -> "12,50 KM", 123456789 -> "1.234.567,89 KM" */
export function formatKm(feninga: number): string {
  assertWholeAmount(feninga);
  const fraction = feninga % 100;
  const whole = (feninga - fraction) / 100;
  const grouped = String(whole).replace(/\B(?=(\d{3})+$)/g, '.');
  return `${grouped},${String(fraction).padStart(2, '0')} KM`;
}
