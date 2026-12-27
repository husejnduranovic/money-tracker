import { describe, expect, it } from 'vitest';
import {
  addMonths,
  formatDate,
  isCalendarDate,
  monthRange,
  parseDate,
  startOfDayInSarajevo,
  startOfWeek,
  todayInSarajevo,
  weekday,
} from './dates.js';

describe('todayInSarajevo', () => {
  it.each([
    ['2026-12-24T22:59:59Z', '2026-12-24'], // 23:59 in winter (UTC+1)
    ['2026-12-24T23:00:00Z', '2026-12-25'], // midnight in winter
    ['2026-07-01T21:59:59Z', '2026-07-01'], // 23:59 in summer (UTC+2)
    ['2026-07-01T22:00:00Z', '2026-07-02'], // midnight in summer
    ['2026-12-31T23:30:00Z', '2027-01-01'],
  ])('%s -> %s', (now, date) => {
    expect(todayInSarajevo(new Date(now))).toBe(date);
  });
});

describe('startOfDayInSarajevo', () => {
  it.each([
    ['2026-12-24', '2026-12-23T23:00:00.000Z'],
    ['2026-07-01', '2026-06-30T22:00:00.000Z'],
    ['2026-03-29', '2026-03-28T23:00:00.000Z'], // the clock changes later that night
    ['2026-03-30', '2026-03-29T22:00:00.000Z'],
    ['2026-10-25', '2026-10-24T22:00:00.000Z'],
    ['2026-10-26', '2026-10-25T23:00:00.000Z'],
  ])('%s -> %s', (date, moment) => {
    expect(startOfDayInSarajevo(date).toISOString()).toBe(moment);
  });
});

describe('isCalendarDate', () => {
  it.each(['2026-12-24', '2028-02-29'])('accepts %s', (text) => {
    expect(isCalendarDate(text)).toBe(true);
  });

  it.each(['2026-02-29', '2026-13-01', '2026-00-10', '24.12.2026.', '2026-12-24T00:00', ''])(
    'rejects %j',
    (text) => {
      expect(isCalendarDate(text)).toBe(false);
    },
  );
});

describe('startOfWeek', () => {
  it.each([
    ['2026-12-21', '2026-12-21'], // Monday
    ['2026-12-27', '2026-12-21'], // Sunday
    ['2027-01-01', '2026-12-28'], // across the new year
    ['2026-03-29', '2026-03-23'], // the clock changes on this day
  ])('%s -> %s', (date, monday) => {
    expect(startOfWeek(date)).toBe(monday);
  });
});

describe('months', () => {
  it('finds the first day of this and the next month', () => {
    expect(monthRange('2026-12')).toEqual({ from: '2026-12-01', before: '2027-01-01' });
  });

  it('moves between months', () => {
    expect(addMonths('2026-01', -1)).toBe('2025-12');
  });
});

it('formats dates the Bosnian way', () => {
  expect(formatDate('2026-12-24')).toBe('24.12.2026.');
  expect(formatDate('2026-02-05')).toBe('05.02.2026.');
});

describe('parseDate', () => {
  it.each(['27.12.2026.', '27.12.2026', ' 27. 12. 2026. '])('reads %j', (text) => {
    expect(parseDate(text)).toBe('2026-12-27');
  });

  it('reads one digit for the day and month, day first', () => {
    expect(parseDate('5.2.2026.')).toBe('2026-02-05');
  });

  it.each(['12/27/2026', '2026-12-27', '30.02.2026.', '27.13.2026.', '27.12.26.', '27.12.', ''])('refuses %j', (text) => {
    expect(parseDate(text)).toBeNull();
  });

  it('reads back what formatDate writes', () => {
    expect(parseDate(formatDate('2026-02-05'))).toBe('2026-02-05');
  });
});

it('counts the days of the week from Monday', () => {
  expect(['2026-12-21', '2026-12-27'].map(weekday)).toEqual([0, 6]);
});
