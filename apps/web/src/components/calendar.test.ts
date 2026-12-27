import { describe, expect, it } from 'vitest';
import { moveByKey, moveMonths, weeksOf } from './calendar';

describe('calendar', () => {
  it('starts every week on Monday', () => {
    const weeks = weeksOf('2026-12'); // 1.12.2026. is a Tuesday
    expect(weeks[0]).toEqual([null, '2026-12-01', '2026-12-02', '2026-12-03', '2026-12-04', '2026-12-05', '2026-12-06']);
    expect(weeks.at(-1)).toEqual(['2026-12-28', '2026-12-29', '2026-12-30', '2026-12-31', null, null, null]);
  });

  it('shows every day once, also in February of a leap year', () => {
    expect(weeksOf('2028-02').flat().filter(Boolean)).toHaveLength(29);
    expect(weeksOf('2027-02')).toHaveLength(4); // exactly four weeks from Monday
  });

  it('keeps the day in another month, or takes its last one', () => {
    expect(moveMonths('2026-12-31', -1)).toBe('2026-11-30');
    expect(moveMonths('2026-12-24', 1)).toBe('2027-01-24');
  });

  it('moves with the keyboard', () => {
    expect(moveByKey('2026-12-24', 'ArrowDown', false)).toBe('2026-12-31');
    expect(moveByKey('2026-12-24', 'Home', false)).toBe('2026-12-21');
    expect(moveByKey('2026-12-24', 'End', false)).toBe('2026-12-27');
    expect(moveByKey('2028-02-29', 'PageUp', true)).toBe('2027-02-28');
    expect(moveByKey('2026-12-24', 'a', false)).toBeNull();
  });
});
