// @vitest-environment jsdom
import { formatKm, isRentOrBill, monthOf } from '@money-tracker/shared';
import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { demoExpenses, inMonth, inSpace, sum, summaryOf, TODAY } from '@/features/demo/data';
import { DemoCategory, DemoExpenses } from '@/features/demo/demo-expenses';
import { DemoDetails } from '@/features/demo/demo-details';
import { DemoHome } from '@/features/demo/demo-home';
import { DemoProvider } from '@/features/demo/demo-provider';
import { DemoSavings } from '@/features/demo/demo-savings';
import { DemoHomeView } from '@/features/demo/home-picture';
import { fakeApi } from '@/test/fake-api';
import { bs } from '@/text/bs';
import { DetailsSlot, Opens } from './details';
import { dayDetails } from './month-details';
import { RealDetails } from './real-details';

vi.mock('next/navigation', () => import('@/test/fake-navigation'));

const text = bs.details;
const own = inSpace(demoExpenses, 'privatno');
let isWide: boolean;
beforeEach(() => {
  isWide = true;
  vi.stubGlobal('matchMedia', (query: string) => ({ matches: query.includes('reduce') || isWide, addEventListener() {}, removeEventListener() {} }));
});

function open(address: string, page: React.ReactNode) {
  window.history.replaceState(null, '', address);
  return render(<DemoProvider>{page}</DemoProvider>);
}
const place = () => document.querySelector<HTMLElement>('[data-details]');
const details = () => place()!;
/** The last amount in a text, in feninga. */
const amountIn = (value: string | null | undefined) => Number(value!.match(/([\d.]+,\d\d) KM(?!.*\d KM)/s)![1]!.replace(/[.,]/g, ''));
const day = (number: number) => document.querySelector<HTMLElement>(`[data-day="${number}"]`)!;
const rowsOf = (root: HTMLElement) => {
  root.querySelectorAll<HTMLElement>('ul + button').forEach((button) => fireEvent.click(button)); // "Još 12 troškova"
  return [...root.querySelectorAll('li button[aria-label^="Uredi"]')].map((row) => amountIn(row.getAttribute('aria-label')));
};
const added = (amounts: number[]) => amounts.reduce((total, one) => total + one, 0);
const bigAmount = () => amountIn(details().querySelector('p.font-bold')!.textContent);

describe('every number shows what it is made of', () => {
  it.each([
    ['Početna', '/demo', <DemoHome key="1" />],
    ['Troškovi', '/demo/troskovi', <DemoExpenses key="2" />],
    ['an earlier month', '/demo/troskovi?mjesec=2026-10', <DemoExpenses key="3" />],
    ['a category', '/demo/troskovi/hrana', <DemoCategory key="4" category="food" />],
    ['Uštedi', '/demo/ustedi', <DemoSavings key="5" />],
  ])('on the page %s', (_, address, page) => {
    open(address, page);
    const numbers = [...document.querySelectorAll<HTMLElement>('button.opens')];
    expect(numbers.length).toBeGreaterThan(2);
    let lists = 0;
    for (const number of numbers) {
      const label = number.getAttribute('aria-label')!;
      fireEvent.click(number);
      expect(place(), label).toBeTruthy();
      expect(number.getAttribute('aria-expanded')).toBe('true');
      const rows = rowsOf(details());
      const sumLine = [...details().querySelectorAll('p')].find((line) => line.textContent.startsWith(text.together));
      if (sumLine) expect(added(rows), label).toBe(amountIn(sumLine.textContent));
      else if (rows.length > 0) expect(added(rows), label).toBe(bigAmount());
      else expect(details().textContent, label).toMatch(/\d/); // a calculation, explained with real numbers
      // The number inside is the one that was tapped. Sentences are compared by what they open, below.
      if (/: [\d.]+,\d\d KM$/.test(label)) expect(bigAmount(), label).toBe(amountIn(label));
      if (rows.length > 0) lists++;
      fireEvent.click(within(details()).getByRole('button', { name: bs.common.close }));
    }
    expect(lists).toBeGreaterThan(0);
    // Each draws a whole page and taps everything on it. The first one also loads the modules, which is slow on a busy computer.
  }, 20_000);

  it('for every day of a month, and of a category', () => {
    for (const [address, page, list] of [
      ['/demo/troskovi', <DemoExpenses key="1" />, own],
      ['/demo/troskovi/kafa-i-pice', <DemoCategory key="2" category="drinks" />, own.filter(({ category }) => category === 'drinks')],
    ] as const) {
      open(address, page);
      for (let number = 1; number <= Number(TODAY.slice(8)); number++) {
        fireEvent.click(day(number));
        const ofDay = list.filter(({ date }) => date === `2026-12-${String(number).padStart(2, '0')}`);
        const expected = ofDay.map(({ amount }) => amount);
        expect(rowsOf(details())).toEqual(expected.toSorted((a, b) => b - a));
        expect(bigAmount()).toBe(added(expected));
        // On Troškovi the bar leaves out rent and bills, and its name says them apart.
        const [bar, fixed] = day(number).getAttribute('aria-label')!.split(', i stanarina i računi ');
        expect(amountIn(bar!)).toBe(added(ofDay.filter((one) => address.endsWith('kafa-i-pice') || !isRentOrBill(one)).map(({ amount }) => amount)));
        expect(amountIn(bar!) + (fixed ? amountIn(fixed) : 0)).toBe(added(expected));
        if (expected.length === 0) expect(within(details()).getByText(text.emptyDay)).toBeTruthy();
      }
      cleanup();
    }
  });
});

describe('one day', () => {
  it('has the date, arrows also into the month before, and the form with this day', () => {
    open('/demo/troskovi', <DemoExpenses />);
    fireEvent.click(day(1));
    expect(within(details()).getByRole('heading', { name: 'utorak, 01.12.2026.' })).toBeTruthy();
    expect(within(details()).getByRole('link', { name: text.addOnDay }).getAttribute('href')).toBe('/demo/dodaj?datum=2026-12-01');
    fireEvent.click(within(details()).getByRole('button', { name: text.previousDay }));
    expect(within(details()).getByRole('heading', { name: 'ponedjeljak, 30.11.2026.' })).toBeTruthy();
    // The whole page went along, and the chosen column is marked.
    expect(new URLSearchParams(window.location.search).get('mjesec')).toBe('2026-11');
    expect(day(30).getAttribute('aria-expanded')).toBe('true');
    fireEvent.click(within(details()).getByRole('button', { name: text.nextDay }));
    expect(new URLSearchParams(window.location.search).get('mjesec')).toBeNull();
  });

  it('never goes into the future', () => {
    open('/demo/troskovi', <DemoExpenses />);
    fireEvent.click(day(27));
    expect(within(details()).getByRole<HTMLButtonElement>('button', { name: text.nextDay }).disabled).toBe(true);
    expect(day(28)).toBeNull();
    cleanup();
    open('/demo/troskovi?detalji=dan-2026-12-28', <DemoExpenses />);
    expect(place()).toBeNull();
  });

  it('counts again after a change and after a delete', async () => {
    open('/demo/troskovi', <DemoExpenses />);
    fireEvent.click(day(21));
    const before = bigAmount();
    const row = details().querySelector<HTMLElement>('li button[aria-label^="Uredi"]')!;
    const old = amountIn(row.getAttribute('aria-label'));
    fireEvent.click(row);
    fireEvent.change(within(details()).getByLabelText(bs.expenses.amount), { target: { value: '1,23' } });
    fireEvent.click(within(details()).getByRole('button', { name: bs.common.save }));
    await waitFor(() => expect(bigAmount()).toBe(before - old + 123));
    expect(added(rowsOf(details()))).toBe(before - old + 123);

    fireEvent.click(details().querySelector<HTMLElement>('li button[aria-label*="1,23 KM"]')!);
    fireEvent.click(within(details()).getByRole('button', { name: bs.common.delete }));
    fireEvent.click(within(await screen.findByRole('alertdialog')).getByRole('button', { name: bs.common.delete }));
    await waitFor(() => expect(bigAmount()).toBe(before - old));
    expect(amountIn(day(21).getAttribute('aria-label'))).toBe(before - old);
  });

  it('works with a keyboard: one stop, arrows between the days, Escape closes', async () => {
    open('/demo/troskovi', <DemoExpenses />);
    expect(document.querySelectorAll('[data-day][tabindex="0"]').length).toBe(1);
    day(27).focus();
    fireEvent.keyDown(day(27), { key: 'ArrowLeft' });
    expect(document.activeElement).toBe(day(26));
    fireEvent.keyDown(day(26), { key: 'Home' });
    expect(document.activeElement).toBe(day(1));
    fireEvent.click(day(1)); // Enter on a button
    fireEvent.keyDown(document.activeElement!, { key: 'Escape' });
    await waitFor(() => expect(place()).toBeNull());
    expect(document.activeElement).toBe(day(1));
  });
});

describe('open and closed', () => {
  it('the back button closes the details and stays on the page, also after going to another day', async () => {
    open('/demo/troskovi?prikaz=dani', <DemoExpenses />);
    fireEvent.click(day(20));
    fireEvent.click(within(details()).getByRole('button', { name: text.previousDay }));
    fireEvent.click(day(5));
    window.history.back();
    await waitFor(() => expect(place()).toBeNull());
    expect(window.location.pathname + window.location.search).toBe('/demo/troskovi?prikaz=dani');
  });

  it('on a phone they open in a panel with a name', async () => {
    isWide = false;
    open('/demo/troskovi', <DemoExpenses />);
    fireEvent.click(day(21));
    const panel = await screen.findByRole('dialog', { name: 'ponedjeljak, 21.12.2026.' });
    expect(place()).toBeNull();
    fireEvent.click(within(panel).getByRole('button', { name: bs.common.close }));
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
    expect(window.location.search).toBe('');
  });

  it('Escape goes back only once when a page has two places for details', async () => {
    window.history.replaceState(null, '', '/before');
    window.history.pushState(null, '', '/dodaj');
    const part = (id: string) => (
      <DemoDetails>
        <Opens id={id} label={id} />
        <DetailsSlot>{(open) => open === id && <p>otvoreno {id}</p>}</DetailsSlot>
      </DemoDetails>
    );
    render(<DemoProvider>{part('jedan')}{part('dva')}</DemoProvider>);
    fireEvent.click(screen.getByRole('button', { name: 'jedan' }));
    expect(screen.getByText('otvoreno jedan')).toBeTruthy();
    fireEvent.keyDown(document.body, { key: 'Escape' });
    await waitFor(() => expect(place()).toBeNull());
    await new Promise((resolve) => setTimeout(resolve, 60)); // a second step back would come now
    expect(window.location.pathname).toBe('/dodaj');
  });

  it('on a phone a tap beside the panel never throws away an open form', async () => {
    isWide = false;
    open('/demo/troskovi', <DemoExpenses />);
    fireEvent.click(day(21));
    const panel = await screen.findByRole('dialog');
    fireEvent.click(panel.querySelector('li button[aria-label^="Uredi"]')!);
    fireEvent.change(within(panel).getByLabelText(bs.expenses.item), { target: { value: 'nešto novo' } });
    fireEvent.keyDown(panel, { key: 'Escape' });
    await new Promise((resolve) => setTimeout(resolve, 60));
    expect(within(panel).getByLabelText<HTMLInputElement>(bs.expenses.item).value).toBe('nešto novo');
  });

  it('after a change of the space they show only the expenses of the new one', async () => {
    const today = '2026-12-21';
    const answer = (item: string) => ({ expenses: [{ ...own[0]!, id: '00000000-0000-7000-8000-0000000000e1', spaceId: '00000000-0000-7000-8000-0000000000b1', item }], total: own[0]!.amount, usual: null });
    const api = fakeApi({ [`GET /spaces/prvi/details?from=${today}&until=${today}`]: answer('Tajna'), [`GET /spaces/drugi/details?from=${today}&until=${today}`]: answer('Zajednička') });
    window.history.replaceState(null, '', `/troskovi?detalji=dan-${today}`);
    const page = (id: string) => (
      <RealDetails space={{ id, type: 'group' }}>
        <DetailsSlot>{(open) => dayDetails(open, { prefix: 'dan', today, onDate: () => undefined })}</DetailsSlot>
      </RealDetails>
    );
    const { rerender } = render(page('prvi'));
    fireEvent.click(await screen.findByRole('button', { name: /^Uredi: Tajna/ }));
    fireEvent.change(screen.getByLabelText(bs.expenses.item), { target: { value: 'pola upisano' } });
    rerender(page('drugi'));
    expect(screen.queryByDisplayValue('pola upisano')).toBeNull();
    expect(await screen.findByRole('button', { name: /^Uredi: Zajednička/ })).toBeTruthy();
    expect(document.body.textContent).not.toContain('Tajna');
    expect(api.calls).toHaveLength(2);
  });

  it('no name of an expense ever stands in the address', () => {
    open('/demo/ustedi', <DemoSavings />);
    fireEvent.click(screen.getByRole('button', { name: `${text.show}: Kafa` }));
    expect(place()).toBeTruthy();
    expect(window.location.search).toMatch(/^\?detalji=prijedlog-[0-9a-z]+$/);
    expect(window.location.search).not.toContain('kaf');
  });

  it('nothing can be tapped in a picture, and nothing looks like it', () => {
    open('/', <DemoHomeView all={demoExpenses} entry={null} />);
    expect(document.querySelectorAll('.opens, .ring-piece, .chart-column, .lucide-chevron-right, main a, button[data-day]').length).toBe(0);
  });
});

describe('a month', () => {
  it('changes the whole page, is marked, and there is a quick way back', () => {
    open('/demo/troskovi', <DemoExpenses />);
    const october = summaryOf(demoExpenses, 'privatno', '2026-10').selected;
    const bar = screen.getByRole('button', { name: `oktobar 2026., ${formatKm(october.total)}` });
    fireEvent.click(bar);
    expect(bar.getAttribute('aria-pressed')).toBe('true');
    expect(screen.getByRole('button', { name: `${bs.expenses.total}: ${formatKm(sum(inMonth(own, '2026-10')))}` })).toBeTruthy();
    expect(screen.getByRole('heading', { name: bs.expenses.daysIn('oktobar') })).toBeTruthy();
    expect(document.querySelectorAll('[data-day]').length).toBe(31);
    fireEvent.click(screen.getAllByRole('button', { name: text.backTo('decembar') })[0]!);
    expect(window.location.search).toBe('');
    expect(screen.queryByRole('button', { name: text.backTo('decembar') })).toBeNull();
  });
});

describe('a category', () => {
  it('leads to the whole day', () => {
    open('/demo/troskovi/kafa-i-pice', <DemoCategory category="drinks" />);
    fireEvent.click(day(21));
    expect(within(details()).getByRole('link', { name: text.wholeDay }).getAttribute('href')).toBe('/demo/troskovi?detalji=dan-2026-12-21');
  });

  it('has no chart of days with expenses on fewer than five', () => {
    const few = (['health', 'other', 'shopping'] as const).find((category) => new Set(own.filter((one) => monthOf(one.date) === '2026-12' && one.category === category).map(({ date }) => date)).size < 5)!;
    open('/demo/troskovi/zdravlje', <DemoCategory category={few} />);
    expect(document.querySelector('[data-day]')).toBeNull();
    expect(screen.queryByRole('heading', { name: bs.expenses.daysIn('decembar') })).toBeNull();
    cleanup();
    open('/demo/troskovi/hrana', <DemoCategory category="food" />);
    expect(day(21)).toBeTruthy();
  });
});
