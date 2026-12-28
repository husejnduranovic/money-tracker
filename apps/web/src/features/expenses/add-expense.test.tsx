// @vitest-environment jsdom
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { useState } from 'react';
import { describe, expect, it, vi } from 'vitest';
import { SessionProvider } from '@/features/session/session';
import { startOver } from '@/lib/start-over';
import { ANA, COFFEE, expense, fakeApi, later } from '@/test/fake-api';
import { bs } from '@/text/bs';
import { AddExpense } from './add-expense';
import { EntryTextProvider, useEntryText } from './entry-text';

vi.mock('@/lib/start-over', () => ({ startOver: vi.fn() }));
vi.mock('next/navigation', () => import('@/test/fake-navigation'));

const PRIVATE = ANA.currentSpaceId;

/** "Dodaj trošak" and a second page with the same field, as in the app. */
function Pages() {
  const [home, setHome] = useState(false);
  const { text, setText } = useEntryText();
  return (
    <>
      <button onClick={() => setHome(!home)}>druga stranica</button>
      {home ? <input aria-label="home" value={text} onChange={(event) => setText(event.target.value)} /> : <AddExpense />}
    </>
  );
}

async function readText(answers: Parameters<typeof fakeApi>[0]) {
  const api = fakeApi({ 'GET /me': ANA, 'POST /extract/text': COFFEE, ...answers });
  render(
    <SessionProvider>
      <EntryTextProvider>
        <Pages />
      </EntryTextProvider>
    </SessionProvider>,
  );
  fireEvent.change(await screen.findByLabelText(bs.add.text), { target: { value: 'kafa 2' } });
  fireEvent.click(screen.getByRole('button', { name: bs.add.read }));
  return api;
}
async function readCoffee(answers: Parameters<typeof fakeApi>[0]) {
  const api = await readText(answers);
  await screen.findByRole('heading', { name: bs.add.preview });
  return api;
}
const save = () => fireEvent.click(screen.getByRole('button', { name: bs.common.save }));
const saved = { expenses: [expense(PRIVATE)] };

it('writes an example into the field, and never loses what was already written', async () => {
  fakeApi({ 'GET /me': ANA });
  render(<SessionProvider><EntryTextProvider><Pages /></EntryTextProvider></SessionProvider>);
  const field = await screen.findByLabelText<HTMLTextAreaElement>(bs.add.text);
  const [first, second] = bs.add.ideas.list;
  const tap = (write: string) => fireEvent.click(screen.getByRole('button', { name: new RegExp(write) }));
  tap(first!.write);
  tap(second!.write);
  expect(field.value).toBe(second!.write);
  fireEvent.change(field, { target: { value: 'hljeb 2' } });
  tap(first!.write);
  expect(field.value).toBe(`hljeb 2, ${first!.write}`);
});

describe('money that was not spent', () => {
  const RECEIVED = { item: 'pizza', amount: 2000, currency: 'BAM' as const };

  it('says calmly that received money is not an expense, and keeps the sentence', async () => {
    await readText({ 'POST /extract/text': { ...COFFEE, expenses: [], received: [RECEIVED] } });
    expect(await screen.findByText(new RegExp(bs.add.received('20,00 KM').replaceAll('.', '\\.')))).toBeTruthy();
    expect(screen.queryByRole('heading', { name: bs.add.preview })).toBeNull();
    expect(screen.getByLabelText<HTMLTextAreaElement>(bs.add.text).value).toBe('kafa 2');
  });

  it('names it in the preview of the other expenses, and saves only those', async () => {
    let sent: unknown;
    await readCoffee({
      'POST /extract/text': { ...COFFEE, received: [RECEIVED] },
      [`POST /spaces/${PRIVATE}/expenses`]: (body: unknown) => ((sent = body), saved),
    });
    expect(screen.getByText(bs.add.received('20,00 KM'))).toBeTruthy();
    save();
    await waitFor(() => expect(sent).toMatchObject({ rows: [{ item: 'Kafa' }] }));
  });

  it('also names a number that was not used', async () => {
    await readText({ 'POST /extract/text': { ...COFFEE, expenses: [], received: [RECEIVED], unusedNumbers: ['3'] } });
    expect(await screen.findByText((_, element) => element?.getAttribute('role') === 'status' && element.textContent.includes(bs.add.unusedNumbers('3')))).toBeTruthy();
  });

  it('asks about unclear money also when the row has no name and opens by itself', async () => {
    const lent = { ...COFFEE.expenses[0]!, item: '', amount: 5000, maybeNotSpent: true };
    await readCoffee({ 'POST /extract/text': { ...COFFEE, expenses: [lent] } });
    fireEvent.change(screen.getByLabelText(bs.expenses.item), { target: { value: 'Edin' } });
    expect(screen.getByText(bs.add.maybeNotSpent)).toBeTruthy();
  });

  it('asks about unclear money, and one touch removes it', async () => {
    const lent = { ...COFFEE.expenses[0]!, item: 'Mirza', maybeNotSpent: true };
    await readCoffee({ 'POST /extract/text': { ...COFFEE, expenses: [...COFFEE.expenses, lent] } });
    expect(screen.getByText(bs.add.maybeNotSpent)).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: bs.add.removeLabel(2) }));
    expect(screen.queryByText(bs.add.maybeNotSpent)).toBeNull();
    expect(screen.queryByText('Mirza')).toBeNull();
  });
});

describe('saving from a sentence', () => {
  it('a slow save never erases a new sentence', async () => {
    const slow = later<object>();
    await readCoffee({ [`POST /spaces/${PRIVATE}/expenses`]: () => slow.promise });
    save();
    fireEvent.click(screen.getByText('druga stranica'));
    fireEvent.change(screen.getByLabelText('home'), { target: { value: 'burek 5' } });
    await act(async () => slow.finish(saved));
    expect(screen.getByLabelText<HTMLInputElement>('home').value).toBe('burek 5');
  });

  it('a slow save empties the field when the saved sentence is still in it', async () => {
    const slow = later<object>();
    await readCoffee({ [`POST /spaces/${PRIVATE}/expenses`]: () => slow.promise });
    save();
    fireEvent.click(screen.getByText('druga stranica'));
    expect(screen.getByLabelText<HTMLInputElement>('home').value).toBe('kafa 2');
    await act(async () => slow.finish(saved));
    expect(screen.getByLabelText<HTMLInputElement>('home').value).toBe('');
  });

  it('keeps the sentence and the preview when saving fails', async () => {
    await readCoffee({}); // the save answers "not found"
    save();
    expect(await screen.findByText(bs.errors.not_found)).toBeTruthy();
    expect(screen.getByText('kafa 2')).toBeTruthy();
    expect(screen.getByRole('heading', { name: bs.add.preview })).toBeTruthy();
  });

  it('names the space also when the total of the month cannot be loaded', async () => {
    const api = await readCoffee({ [`POST /spaces/${PRIVATE}/expenses`]: saved });
    save();
    expect(await screen.findByText(bs.add.savedIn(bs.spaces.private))).toBeTruthy();
    expect(api.calls).toContain(`GET /spaces/${PRIVATE}/summary`);
    expect(screen.queryByText(bs.add.monthNow(bs.spaces.private))).toBeNull();
  });

  it('sends who opened the preview, and starts over when the login belongs to someone else', async () => {
    const bodies: unknown[] = [];
    await readCoffee({
      [`POST /spaces/${PRIVATE}/expenses`]: (body) => {
        bodies.push(body);
        return 'other_person';
      },
    });
    save();
    await waitFor(() => expect(startOver).toHaveBeenCalledOnce());
    expect(bodies).toMatchObject([{ openedBy: ANA.id }]);
  });

  it('sends who opened the manual form too', async () => {
    const bodies: unknown[] = [];
    fakeApi({ 'GET /me': ANA, [`POST /spaces/${PRIVATE}/expenses`]: (body) => { bodies.push(body); return saved; } });
    render(<SessionProvider><EntryTextProvider><Pages /></EntryTextProvider></SessionProvider>);
    fireEvent.click(await screen.findByRole('button', { name: bs.add.manual }));
    fireEvent.change(screen.getByLabelText(bs.expenses.item), { target: { value: 'Kafa' } });
    fireEvent.change(screen.getByLabelText(bs.expenses.amount), { target: { value: '2' } });
    fireEvent.click(screen.getByLabelText(bs.expenses.category));
    const drinks = await screen.findByRole('option', { name: bs.categories.drinks });
    // The list ignores a click without the pointer events a browser sends before it.
    fireEvent.pointerDown(drinks, { pointerType: 'mouse' });
    fireEvent.mouseMove(drinks);
    fireEvent.click(drinks);
    save();
    await waitFor(() => expect(bodies).toMatchObject([{ openedBy: ANA.id, rows: [{ item: 'Kafa', amount: 200 }] }]));
  });

  it('sends one save for a double click', async () => {
    const api = await readCoffee({ [`POST /spaces/${PRIVATE}/expenses`]: saved });
    const button = screen.getByRole('button', { name: bs.common.save });
    fireEvent.click(button);
    fireEvent.click(button);
    await waitFor(() => expect(screen.queryByRole('heading', { name: bs.add.preview })).toBeNull());
    expect(api.calls.filter((call) => call.startsWith('POST /spaces'))).toEqual([`POST /spaces/${PRIVATE}/expenses`]);
  });
});

describe('the form for one day', () => {
  const show = async (address: string) => {
    window.history.replaceState(null, '', address);
    fakeApi({ 'GET /me': ANA });
    render(
      <SessionProvider>
        <EntryTextProvider>
          <AddExpense />
        </EntryTextProvider>
      </SessionProvider>,
    );
  };

  it('opens with the date filled in', async () => {
    await show('/dodaj?datum=2026-03-05');
    expect((await screen.findByLabelText<HTMLInputElement>(bs.expenses.date)).value).toBe('05.03.2026.');
  });

  it.each(['2999-01-01', '2026-02-30', 'juče'])('ignores a day that cannot be: %s', async (date) => {
    await show(`/dodaj?datum=${date}`);
    expect(await screen.findByLabelText(bs.add.text)).toBeTruthy();
    expect(screen.queryByLabelText(bs.expenses.date)).toBeNull();
  });
});
