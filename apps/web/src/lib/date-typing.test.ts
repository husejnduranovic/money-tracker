import { parseDate } from '@money-tracker/shared';
import { describe, expect, it } from 'vitest';
import { withDots } from './date-typing';

const typing = (keys: string) => [...keys].reduce((text, key) => withDots(text, text + key), '');

describe('withDots', () => {
  it('needs only digits', () => {
    expect(typing('27122026')).toBe('27.12.2026');
    expect(parseDate(typing('27122026'))).toBe('2026-12-27');
  });

  it("doesn't double dots that are typed too", () => {
    expect(typing('27.12.2026.')).toBe('27.12.2026.');
    expect(typing('5.2.2026')).toBe('5.2.2026');
  });

  it('lets everything be deleted', () => {
    expect(withDots('27.', '27')).toBe('27');
    expect(withDots('27.12.', '27.12')).toBe('27.12');
  });

  it('leaves a pasted date as it is', () => {
    expect(withDots('', '27.12.2026.')).toBe('27.12.2026.');
  });
});
