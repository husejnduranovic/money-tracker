// Money is always a whole number in the smallest unit: feninga for KM, cents for EUR.
// Decimal numbers are never used, because they lose precision.

/** 1 EUR = 1.95583 KM, written as a whole number of 1/100000 KM. */
const EUR_RATE = 195_583;
const EUR_RATE_SCALE = 100_000;

/** 1.000.000,00 in either currency. Stops typing mistakes and keeps the result inside a database integer. */
export const MAX_AMOUNT = 100_000_000;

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

/** Divides an amount into equal parts. Half a fening rounds up. Only whole numbers are used, also in between. */
export function divideAmount(amount: number, parts: number): number {
  assertWholeAmount(amount);
  if (!Number.isSafeInteger(parts) || parts < 1) throw new RangeError(`Parts must be a whole number above zero. Got: ${parts}`);
  const rest = amount % parts;
  return (amount - rest) / parts + (rest * 2 >= parts ? 1 : 0);
}

/** 1250 -> "12,50 KM", 123456789 -> "1.234.567,89 KM" */
export function formatKm(feninga: number): string {
  assertWholeAmount(feninga);
  const fraction = feninga % 100;
  const whole = (feninga - fraction) / 100;
  const grouped = String(whole).replace(/\B(?=(\d{3})+$)/g, '.');
  return `${grouped},${String(fraction).padStart(2, '0')} KM`;
}

/**
 * Reads an amount as people type it and returns feninga or cents, or null if it isn't clear.
 * "12,50" and "12.50" -> 1250, "1.234,50" -> 123450.
 * A dot before exactly three digits separates thousands, as usual here: "1.234" -> 123400.
 * "0.500" is not clear, because thousands never start with a zero.
 */
export function parseAmount(text: string): number | null {
  const match =
    /^([1-9]\d{0,2}(?:\.\d{3})+|\d+)(?:,(\d{1,2}))?$/.exec(text.trim()) ??
    /^(\d+)\.(\d{1,2})$/.exec(text.trim());
  if (!match) return null;
  const whole = Number((match[1] ?? '').replaceAll('.', ''));
  const amount = whole * 100 + Number((match[2] ?? '').padEnd(2, '0'));
  return Number.isSafeInteger(amount) ? amount : null;
}

/** 1250 -> "12,50", the way it is typed into a form. */
export function amountToInput(amount: number): string {
  return formatKm(amount).replace(' KM', '').replaceAll('.', '');
}

/** The middle one of the amounts, or the average of the two in the middle. One very large amount changes nothing. */
export function median(amounts: readonly number[]): number {
  const sorted = amounts.toSorted((a, b) => a - b);
  const middle = Math.floor(sorted.length / 2);
  return sorted.length % 2 === 1 ? sorted[middle]! : divideAmount(sorted[middle - 1]! + sorted[middle]!, 2);
}
