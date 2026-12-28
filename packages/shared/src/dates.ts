import { z } from 'zod';

// Calendar dates are plain "2026-12-24" text. "Today" always means today in Sarajevo,
// no matter where the server or the phone is.

export const TIME_ZONE = 'Europe/Sarajevo';

const sarajevoDate = new Intl.DateTimeFormat('en', {
  timeZone: TIME_ZONE,
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
});

/** Today's date in Sarajevo, for example "2026-12-24". */
export function todayInSarajevo(now: Date = new Date()): string {
  const parts = sarajevoDate.formatToParts(now);
  const get = (type: string) => parts.find((part) => part.type === type)?.value ?? '';
  return `${get('year')}-${get('month')}-${get('day')}`;
}

/** The moment a day starts in Sarajevo: "2026-12-24" -> 2026-12-23T23:00:00Z. */
export function startOfDayInSarajevo(date: string): Date {
  // Midnight there is 22:00 UTC the day before in summer, and 23:00 UTC in winter.
  const summer = new Date(toUtc(date).getTime() - 2 * 3_600_000);
  return todayInSarajevo(summer) === date ? summer : new Date(summer.getTime() + 3_600_000);
}

/** Midnight UTC of a calendar date. Used only to count days, never shown. */
function toUtc(date: string): Date {
  return new Date(`${date}T00:00:00Z`);
}

/** True for a real date like "2026-12-24", false for "2026-02-30" or other text. */
export function isCalendarDate(text: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(text)) return false;
  const date = toUtc(text);
  return !Number.isNaN(date.getTime()) && date.toISOString().slice(0, 10) === text;
}

export const calendarDateSchema = z.string().refine(isCalendarDate);

export function addDays(date: string, days: number): string {
  const result = toUtc(date);
  result.setUTCDate(result.getUTCDate() + days);
  return result.toISOString().slice(0, 10);
}

/** The Monday of the week that contains the date. */
export function startOfWeek(date: string): string {
  return addDays(date, -weekday(date));
}

/** "2026-12-24" -> "2026-12" */
export function monthOf(date: string): string {
  return date.slice(0, 7);
}

/** "2026-12", 1 -> "2027-01" */
export function addMonths(month: string, count: number): string {
  const date = toUtc(`${month}-01`);
  date.setUTCMonth(date.getUTCMonth() + count);
  return date.toISOString().slice(0, 7);
}

/** The first day of the month, and the first day of the next one. */
export function monthRange(month: string): { from: string; before: string } {
  return { from: `${month}-01`, before: `${addMonths(month, 1)}-01` };
}

/** "2026-12" -> 31 */
export function daysInMonth(month: string): number {
  return Number(addDays(monthRange(month).before, -1).slice(8));
}

/** From one day to another, both included. */
export function countDays(from: string, to: string): number {
  return Math.round((toUtc(to).getTime() - toUtc(from).getTime()) / 86_400_000) + 1;
}

/** "2026-12-24" -> "24.12.2026." */
export function formatDate(date: string): string {
  const [year, month, day] = date.split('-');
  return `${day}.${month}.${year}.`;
}

/**
 * Reads a date as people here write it: "27.12.2026.", also without the last dot, with spaces or
 * with one digit for the day or month. Anything else, or a day that doesn't exist, is null.
 */
export function parseDate(text: string): string | null {
  const match = /^(\d{1,2})\.\s*(\d{1,2})\.\s*(\d{4})\.?$/.exec(text.trim());
  if (!match) return null;
  const [, day = '', month = '', year = ''] = match;
  const date = `${year}-${month.padStart(2, '0')}-${day.padStart(2, '0')}`;
  return isCalendarDate(date) ? date : null;
}

/** 0 for Monday, 6 for Sunday. */
export function weekday(date: string): number {
  return (toUtc(date).getUTCDay() + 6) % 7;
}
