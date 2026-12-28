import { addMonths, daysInMonth, formatDate, formatKm, isCalendarDate, monthOf, startOfWeek, type Budget, type CategoryMonth, type Summary } from '@money-tracker/shared';
import type { ReactNode } from 'react';
import { percentOf } from '@/components/app/amount';
import { averageSentence, averageOfMonths, bs, comparisonSentence, expectedSentences, monthName } from '@/text/bs';
import { DayDetails, ListDetails, OneDetails, WordsDetails } from './contents';

// What opens from the numbers of a month: on Početna, on Troškovi and on the page of a category. The names of the
// details stand in the address, so they are in Bosnian like the rest of it.

const text = bs.details;

/** The days of a month that count: up to today in the current one. */
export const daysOf = (month: string, today: string) => ({ from: `${month}-01`, until: month === monthOf(today) ? today : `${month}-${daysInMonth(month)}` });

const isDay = (id: string, prefix: string) => id.startsWith(`${prefix}-`);
const dayIn = (id: string, prefix: string) => id.slice(prefix.length + 1);

/** "dan-2026-12-21". A day that isn't real, or is still to come, opens nothing. */
export function dayDetails(id: string, { prefix, today, category, onDate }: { prefix: string; today: string; category?: CategoryMonth['category']; onDate: (date: string) => void }): ReactNode {
  if (!isDay(id, prefix)) return null;
  const date = dayIn(id, prefix);
  if (!isCalendarDate(date) || date > today) return null;
  return <DayDetails date={date} category={category} onDate={onDate} />;
}

function compared({ month, total, before, category }: { month: string; total: number; before: { amount: number; until: string }; category?: CategoryMonth['category'] }, today: string): ReactNode {
  const now = daysOf(month, today);
  const earlier = addMonths(month, -1);
  const more = total - before.amount;
  return (
    <ListDetails
      title={more > 0 ? text.comparedMore : more < 0 ? text.comparedLess : text.comparedSame}
      amount={Math.abs(more)}
      words={[comparisonSentence({ until: now.until, amount: total }, before, month !== monthOf(today))]}
      parts={[
        { label: monthName(month).split(' ')[0]!, query: { ...now, category } },
        { label: monthName(earlier).split(' ')[0]!, query: { from: `${earlier}-01`, until: before.until, category } },
      ]}
    />
  );
}

export function monthDetails(id: string, { selected, budget, today }: { selected: Summary['selected']; budget: Budget | null; today: string }): ReactNode {
  const { month, total, before, perDay, expected, expectedFrom, largest } = selected;
  const range = daysOf(month, today);
  if (id === 'ukupno') return <ListDetails title={text.wholeMonth} detail={monthName(month)} parts={[{ label: '', query: range }]} />;
  if (id === 'prosjek') return <ListDetails title={bs.expenses.perDay} detail={monthName(month)} amount={perDay} words={[averageSentence(total, Number(range.until.slice(8)), perDay)]} parts={[{ label: '', query: range }]} />;
  if (id === 'poredjenje' && before) return compared({ month, total, before }, today);
  if (id === 'ocekivano' && expected !== null && expectedFrom) return <WordsDetails title={bs.expenses.expected} amount={expected} words={expectedSentences({ total, expected, from: expectedFrom, budget, today })} />;
  if (id === 'najveci' && largest[0]) return <OneDetails title={bs.home.largest} expense={largest[0]} />;
  if (id === 'sedmica') {
    const monday = startOfWeek(today);
    return <ListDetails title={bs.home.week} detail={text.since(formatDate(monday))} parts={[{ label: '', query: { from: monday, until: today } }]} />;
  }
  return null;
}

export function categoryDetails(id: string, { category, month, total, monthTotal, before, average }: Omit<CategoryMonth, 'expenses'>, today: string): ReactNode {
  const query = { ...daysOf(month, today), category };
  if (id === 'ukupno') return <ListDetails title={bs.categories[category]} detail={monthName(month)} parts={[{ label: '', query }]} />;
  if (id === 'poredjenje' && before) return compared({ month, total, before, category }, today);
  if (id === 'prosjek' && average) return <WordsDetails title={bs.expenses.average} amount={average.amount} words={[averageOfMonths(average)]} />;
  if (id === 'udio' && monthTotal > 0) return <WordsDetails title={bs.expenses.shareLabel} words={[text.share(bs.categories[category], formatKm(total), formatKm(monthTotal), percentOf(total, monthTotal))]} />;
  return null;
}
