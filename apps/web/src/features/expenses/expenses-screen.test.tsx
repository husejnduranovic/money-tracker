// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import type { ReactNode } from 'react';
import { SWRConfig } from 'swr';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { categoryMonthSchema, monthOf, summarize, summarySchema, todayInSarajevo, type Expense } from '@money-tracker/shared';
import { SessionProvider } from '@/features/session/session';
import { ANA, expense, fakeApi } from '@/test/fake-api';
import { bs } from '@/text/bs';
import { CategoryScreen } from './category-screen';
import { ExpensesScreen } from './expenses-screen';

vi.mock('next/navigation', () => import('@/test/fake-navigation'));
afterEach(() => vi.unstubAllGlobals());

const SPACE = ANA.currentSpaceId;
const month = monthOf(todayInSarajevo());
const PAGE = `GET /spaces/${SPACE}/expenses?month=${month}`;
const one = (last: string, item: string, amount: number, day: string): Expense => ({ ...expense(SPACE), id: `00000000-0000-7000-8000-0000000000${last}`, item, amount, originalAmount: amount, date: `2020-05-${day}` });
// The second day continues on the next page.
const FIRST = { expenses: [one('01', 'Kafa', 200, '03'), one('02', 'Hljeb', 300, '02')], next: 'more' };
const SECOND = { expenses: [one('03', 'Čaj', 150, '02')], next: null };

const SUMMARY = summarySchema.parse(
  summarize({ rows: [{ date: `${month}-01`, category: 'drinks', amount: 650, count: 3 }], daily: [], largest: [], first: `${month}-01`, today: todayInSarajevo(), month }),
);

let api: ReturnType<typeof fakeApi>;
beforeEach(async () => {
  window.history.replaceState(null, '', '/troskovi?prikaz=dani');
  api = fakeApi({ 'GET /me': ANA, [`GET /spaces/${SPACE}/summary?month=${month}`]: SUMMARY, [PAGE]: FIRST, [`${PAGE}&after=more`]: SECOND });
  show(<ExpensesScreen />);
  await screen.findByRole('button', { name: /^Uredi: Kafa/ });
});
const show = (page: ReactNode) => render(<SWRConfig value={{ provider: () => new Map(), dedupingInterval: 0, shouldRetryOnError: false }}><SessionProvider>{page}</SessionProvider></SWRConfig>);
const day = (date: string) => within(screen.getByRole('region', { name: date })).getByRole('heading').textContent;
const search = (value: string) => fireEvent.change(screen.getByRole('textbox', { name: bs.expenses.search }), { target: { value } });

it('shows the total of a day only when the whole day is here', async () => {
  expect(day('03.05.2020.')).toContain('2,00 KM');
  expect(day('02.05.2020.')).toBe('02.05.2020.');
  fireEvent.click(screen.getByRole('button', { name: bs.expenses.showMore }));
  await waitFor(() => expect(day('02.05.2020.')).toContain('4,50 KM'));
});

it('searches the pages that are not here yet', async () => {
  search('caj');
  expect(await screen.findByRole('button', { name: /^Uredi: Čaj/ })).toBeTruthy();
  expect(screen.queryByRole('button', { name: /^Uredi: Kafa/ })).toBeNull();
  expect(screen.getByText(bs.expenses.found('1 trošak', '1,50 KM'))).toBeTruthy();
});

it('stops searching after an error and says so', async () => {
  api.answers[`${PAGE}&after=more`] = 'server_error';
  search('caj');
  expect(await screen.findByText(bs.errors.server_error)).toBeTruthy();
  expect(screen.queryByText(bs.expenses.searching)).toBeNull();
  const asked = api.calls.length;
  await new Promise((resolve) => setTimeout(resolve, 60));
  expect(api.calls.length).toBe(asked);
});

it('keeps an open row with its changes during a search', async () => {
  fireEvent.click(screen.getByRole('button', { name: /^Uredi: Kafa/ }));
  fireEvent.change(screen.getByLabelText(bs.expenses.amount), { target: { value: '9,99' } });
  search('caj');
  await screen.findByRole('button', { name: /^Uredi: Čaj/ });
  expect(screen.getByLabelText<HTMLInputElement>(bs.expenses.amount).value).toBe('9,99');
  search('nema');
  expect(screen.getByText(bs.expenses.notFound('nema'))).toBeTruthy();
});

it('deletes only after a question', async () => {
  fireEvent.click(screen.getByRole('button', { name: /^Uredi: Kafa/ }));
  fireEvent.click(screen.getByRole('button', { name: bs.common.delete }));
  const question = await screen.findByRole('alertdialog');
  expect(api.calls.some((call) => call.startsWith('DELETE'))).toBe(false);
  fireEvent.click(within(question).getByRole('button', { name: bs.common.delete }));
  await waitFor(() => expect(api.calls.some((call) => call.startsWith('DELETE'))).toBe(true));
});

it('shows categories first, and each one opens its own page', async () => {
  fireEvent.click(screen.getByRole('button', { name: bs.expenses.byCategories }));
  const card = await screen.findByRole('link', { name: bs.expenses.openCategory(bs.categories.drinks) });
  expect(card.getAttribute('href')).toBe('/troskovi/kafa-i-pice');
  expect(card.textContent).toContain('100 % · 3 troška');
  expect(card.textContent).toContain('6,50 KM');
  expect(screen.queryByRole('button', { name: /^Uredi: Kafa/ })).toBeNull();
  expect(window.location.search).toBe('');
  // The search works from here too, and shows single expenses.
  search('kafa');
  expect(await screen.findByRole('button', { name: /^Uredi: Kafa/ })).toBeTruthy();
});

describe('the page of a category', () => {
  const PAGE_OF_DRINKS = `GET /spaces/${SPACE}/categories/drinks?month=${month}`;
  const typed = 'kafa u gradu za 2 marke';
  const drinks = (expenses: Expense[]) =>
    categoryMonthSchema.parse({ category: 'drinks', month, total: 550, monthTotal: 1100, before: null, months: SUMMARY.months, average: null, expenses });

  beforeEach(() => {
    cleanup();
    window.history.replaceState(null, '', '/troskovi/kafa-i-pice');
    api.answers[PAGE_OF_DRINKS] = drinks([one('01', 'kafa', 200, '03'), one('02', 'Kafa', 200, '02'), { ...one('03', typed, 150, '01'), canEdit: false, createdBy: { name: 'Lejla', isMe: false } }]);
    show(<CategoryScreen category="drinks" />);
  });

  it('joins equal names, and opens them to see each one', async () => {
    const joined = await screen.findByRole('button', { name: /^Kafa\s*2 puta/ });
    expect(joined.textContent).toContain('4,00 KM');
    expect(screen.queryByRole('button', { name: /^Uredi: Kafa/ })).toBeNull();
    fireEvent.click(joined);
    expect(screen.getAllByRole('button', { name: /^Uredi: Kafa/ })).toHaveLength(2);
  });

  it('shows what was typed only inside the expense, also when someone else added it', async () => {
    const row = await screen.findByRole('button', { name: /^Otvori:/ });
    expect(screen.queryByText(bs.expenses.typed(typed))).toBeNull();
    fireEvent.click(row);
    expect(screen.queryByRole('button', { name: bs.common.save })).toBeNull();
    expect(screen.getByText(bs.expenses.addedBy('Lejla'))).toBeTruthy();
    expect(document.body.textContent).toContain(bs.expenses.typed(typed));
  });
});

describe('the details of a day', () => {
  const today = todayInSarajevo();
  const DETAILS = `GET /spaces/${SPACE}/details?from=${today}&until=${today}`;
  const coffee = { ...one('04', 'Kafa u gradu', 350, '01'), date: today };

  it('come from the API for this space only, and lead to the form with this day', async () => {
    api.answers[DETAILS] = { expenses: [coffee], total: 350, usual: null };
    fireEvent.click(document.querySelector(`[data-day="${Number(today.slice(8))}"]`)!);
    const panel = within(await screen.findByRole('dialog'));
    expect(await panel.findByRole('button', { name: /^Uredi: Kafa u gradu, 3,50 KM/ })).toBeTruthy();
    expect(panel.getByRole('link', { name: bs.details.addOnDay }).getAttribute('href')).toBe(`/dodaj?datum=${today}`);
    expect(api.calls.filter((call) => call.includes('/details')).every((call) => call === DETAILS)).toBe(true);
  });

  it('say so when they cannot be loaded, and can be tried again', async () => {
    fireEvent.click(document.querySelector(`[data-day="${Number(today.slice(8))}"]`)!);
    const panel = within(await screen.findByRole('dialog'));
    const again = await panel.findByRole('button', { name: bs.common.retry });
    api.answers[DETAILS] = { expenses: [], total: 0, usual: null };
    fireEvent.click(again);
    expect(await panel.findByText(bs.details.emptyDay)).toBeTruthy();
  });
});
