// @vitest-environment jsdom
import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { SWRConfig } from 'swr';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { monthOf, todayInSarajevo, type Expense } from '@money-tracker/shared';
import { SessionProvider } from '@/features/session/session';
import { ANA, expense, fakeApi } from '@/test/fake-api';
import { bs } from '@/text/bs';
import { ExpensesScreen } from './expenses-screen';

vi.mock('next/navigation', () => ({ usePathname: () => '/troskovi' }));
afterEach(() => vi.unstubAllGlobals());

const SPACE = ANA.currentSpaceId;
const month = monthOf(todayInSarajevo());
const PAGE = `GET /spaces/${SPACE}/expenses?month=${month}`;
const one = (last: string, item: string, amount: number, day: string): Expense => ({ ...expense(SPACE), id: `00000000-0000-7000-8000-0000000000${last}`, item, amount, originalAmount: amount, date: `2020-05-${day}` });
// The second day continues on the next page.
const FIRST = { expenses: [one('01', 'Kafa', 200, '03'), one('02', 'Hljeb', 300, '02')], next: 'more' };
const SECOND = { expenses: [one('03', 'Čaj', 150, '02')], next: null };

let api: ReturnType<typeof fakeApi>;
beforeEach(async () => {
  const summary = { today: 0, week: 0, month: 650, selected: { month, total: 650, categories: [{ category: 'drinks', amount: 650 }] } };
  api = fakeApi({ 'GET /me': ANA, [`GET /spaces/${SPACE}/summary?month=${month}`]: summary, [PAGE]: FIRST, [`${PAGE}&after=more`]: SECOND });
  render(<SWRConfig value={{ provider: () => new Map(), dedupingInterval: 0, shouldRetryOnError: false }}><SessionProvider><ExpensesScreen /></SessionProvider></SWRConfig>);
  await screen.findByRole('button', { name: /^Uredi: Kafa/ });
});
const day = (date: string) => within(screen.getByRole('region', { name: date })).getByRole('heading').textContent;
const search = (value: string) => fireEvent.change(screen.getByRole('textbox', { name: bs.expenses.search }), { target: { value } });

it('shows the total of a day only when the whole day is here', async () => {
  expect(day('03.05.2020.')).toContain('2,00 KM');
  expect(day('02.05.2020.')).toBe('02.05.2020.');
  fireEvent.click(screen.getByRole('button', { name: bs.expenses.more }));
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
