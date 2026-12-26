import { describe, expect, it } from 'vitest';
import { amountToInput, eurCentsToFeninga, formatKm, parseAmount } from './money.js';

describe('formatKm', () => {
  it.each([
    [0, '0,00 KM'],
    [5, '0,05 KM'],
    [1250, '12,50 KM'],
    [100_000, '1.000,00 KM'],
    [123_456_789, '1.234.567,89 KM'],
  ])('%i -> %s', (feninga, text) => {
    expect(formatKm(feninga)).toBe(text);
  });

  it('rejects decimals and negative amounts', () => {
    expect(() => formatKm(12.5)).toThrow(RangeError);
    expect(() => formatKm(-1)).toThrow(RangeError);
  });
});

describe('eurCentsToFeninga', () => {
  it.each([
    [0, 0],
    [1, 2], // 1.95583
    [100, 196], // 195.583
    [1500, 2934], // 15 EUR = 29.33745 KM
    [10_000, 19_558], // 195.583 KM
    [50_000, 97_792], // exactly 97791.5, rounds up
    [100_000_000, 195_583_000],
  ])('%i cents -> %i feninga', (cents, feninga) => {
    expect(eurCentsToFeninga(cents)).toBe(feninga);
  });

  it('rejects decimals, negative amounts and amounts too large to be exact', () => {
    expect(() => eurCentsToFeninga(0.5)).toThrow(RangeError);
    expect(() => eurCentsToFeninga(-1)).toThrow(RangeError);
    expect(() => eurCentsToFeninga(Number.MAX_SAFE_INTEGER)).toThrow(RangeError);
  });
});

describe('parseAmount', () => {
  it.each([
    ['3', 300],
    ['12,5', 1250],
    ['12,50', 1250],
    ['12.50', 1250],
    [' 0,05 ', 5],
    ['1.234', 123_400], // a dot before three digits separates thousands
    ['1.234,50', 123_450],
    ['1.234.567,89', 123_456_789],
    ['1234,5', 123_450],
    ['0', 0],
  ])('%j -> %i', (text, amount) => {
    expect(parseAmount(text)).toBe(amount);
  });

  it.each(['', 'abc', '-5', '+5', '1,234', '12,505', '1,234.50', '0.500', '012.500', '1.23.45', '12,', ',50', '1e3', '5 KM'])(
    'does not guess %j',
    (text) => {
      expect(parseAmount(text)).toBeNull();
    },
  );

  it('reads back what amountToInput writes', () => {
    for (const amount of [1, 1250, 123_456, 100_000_000]) {
      expect(parseAmount(amountToInput(amount))).toBe(amount);
    }
  });
});
