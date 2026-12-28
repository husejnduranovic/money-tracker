// @vitest-environment jsdom
import { budgetOf, type Budget } from '@money-tracker/shared';
import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { bs, busySentence, todaySentence } from '@/text/bs';
import { TodayNotes } from './today-notes';

const TODAY = '2026-12-25'; // a Friday
const friday = { weekday: 4, average: 6200, days: 12, weeks: 12, from: '2026-10-02', until: '2026-12-24' };
const budget = (spent: number, spentToday = 0): Budget => budgetOf({ amount: 100_000, goal: 0, spent, spentToday, today: TODAY });

describe('today beside a usual day', () => {
  it('is one sentence: more, less so far, or about the same', () => {
    expect(todaySentence({ day: 2300, usual: 1400, without: true })).toBe('Danas je potrošeno 23 KM, 9 KM više nego obično.');
    expect(todaySentence({ day: 1240, usual: 2000, without: true })).toBe('Danas je do sada potrošeno 12,40 KM, 8 KM manje nego obično.');
    expect(todaySentence({ day: 2050, usual: 2000, without: false })).toBe('Danas je potrošeno 20,50 KM, otprilike kao i obično.');
  });
});

describe('a weekday that usually costs more', () => {
  it('says what is left for today, or the average without a budget', () => {
    // 100 KM a day would be left for 7 days, 28 KM of it is spent.
    expect(busySentence(friday, budget(30_000 + 2800, 2800))).toBe('Petkom obično potrošiš više. Danas možeš još 72 KM.');
    expect(busySentence(friday, null)).toBe('Petkom obično potrošiš više. U prosjeku to bude 62 KM.');
  });

  it('is quiet when the budget has nothing left for today, because the budget says that itself', () => {
    expect(busySentence(friday, budget(30_000 + 12_000, 12_000))).toBeNull();
    expect(busySentence(friday, budget(100_000))).toBeNull();
  });
});

it('shows no card when there is nothing to say, and says what is left out when there is', () => {
  const { container, rerender } = render(<TodayNotes summary={{ comparedToday: null, busyToday: null, budget: null }} today={TODAY} />);
  expect(container.childElementCount).toBe(0);
  rerender(<TodayNotes today={TODAY} />);
  expect(container.childElementCount).toBe(0);
  rerender(<TodayNotes summary={{ comparedToday: { day: 2300, usual: 1400, without: false }, busyToday: friday, budget: null }} today={TODAY} />);
  expect(screen.getByText(bs.home.comparedNote)).toBeTruthy();
  expect(screen.getByText(/^Petkom/)).toBeTruthy();
});
