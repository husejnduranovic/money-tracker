// @vitest-environment jsdom
import { applyChoices, firstSuggestions, type Advice, type ReadySavings, type Savings } from '@money-tracker/shared';
import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { SWRConfig } from 'swr';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { inSpace, demoExpenses, savingsOf } from '@/features/demo/data';
import { SessionProvider } from '@/features/session/session';
import { ANA, fakeApi, HOUSE, later } from '@/test/fake-api';
import { acceptedSentence, bs, shortKm, stepLabel, suggestionSentence } from '@/text/bs';
import { ownAdvice } from './own-advice';
import { SavingsScreen } from './savings-screen';

vi.mock('next/navigation', () => import('@/test/fake-navigation'));
beforeEach(() => localStorage.clear());
afterEach(() => vi.unstubAllGlobals());

const text = bs.savings;
const OWN = ANA.currentSpaceId;
const GOAL = 10_000;
const all = savingsOf(inSpace(demoExpenses, 'privatno'), GOAL).facts as ReadySavings;
// Three cuts are enough here, and searching by role is slow with more.
const facts = { ...all, cuts: all.cuts.filter(({ name }) => ['Kafa', 'Cigarete', 'Netflix'].includes(name ?? '')) };
const first = firstSuggestions(facts.cuts, GOAL);
const find = (name: string) => first.find(({ cut }) => cut.name === name)!;
const [coffee, netflix] = [find('Kafa'), find('Netflix')];
const at = (name: string, less: number) => applyChoices(facts.cuts, [{ id: find(name).cut.id, less }]).cuts.find(({ cut }) => cut.name === name)!;
const base = { goal: GOAL, facts, advice: null, canWrite: false } satisfies Savings;

function show(savings: Savings, answers: Parameters<typeof fakeApi>[0] = {}, me = ANA) {
  const api = fakeApi({ 'GET /me': me, [`GET /spaces/${me.currentSpaceId}/savings`]: savings, ...answers });
  const view = render(<SWRConfig value={{ provider: () => new Map() }}><SessionProvider><SavingsScreen /></SessionProvider></SWRConfig>);
  return { ...api, ...view };
}
const result = () => within(screen.getByRole('region', { name: text.resultStep }));
const button = (name: string) => screen.getByRole<HTMLButtonElement>('button', { name });
const tap = (name: string) => fireEvent.click(button(name));

it('says every suggestion as a full sentence with now, the change and the result', () => {
  const cut = { ...coffee.cut, times: 9, amount: 7800, max: 9 };
  expect(suggestionSentence({ cut, less: 4, saving: 3466 })).toBe('Kafa: sada 9 puta sedmično. Smanji na 5 i uštediš 34,66 KM mjesečno.');
  expect(suggestionSentence({ cut, less: 9, saving: 7800 })).toBe('Kafa: sada 9 puta sedmično. Bez toga uštediš 78 KM mjesečno.');
  expect(suggestionSentence({ cut: { ...netflix.cut, amount: 2400 }, less: 1, saving: 2400 })).toBe('Netflix, 24 KM mjesečno. Koristiš li ga?');
  expect(suggestionSentence({ cut: { ...netflix.cut, name: 'Teretana', amount: 4000 }, less: 1, saving: 4000 })).toBe('Teretana, 40 KM mjesečno. Koristiš li je?');
  const shopping = { ...cut, kind: 'category' as const, category: 'shopping' as const, name: null, times: null, usual: 10_000, amount: 17_130 };
  expect(suggestionSentence({ cut: shopping, less: 7, saving: 7000 })).toBe('Kupovina: sada 171,30 KM mjesečno. Smanji na 101,30 KM i uštediš 70 KM mjesečno.');
});

it('adds up only what was accepted, at once, and says what is missing to the goal', async () => {
  show(base);
  await screen.findByText(suggestionSentence(coffee));
  expect(result().getByText(text.resultEmpty)).toBeTruthy();
  expect(result().getByText(text.missing(shortKm(GOAL)))).toBeTruthy();

  // Minus is fewer times a week, so more saved. The sentence follows.
  tap(stepLabel(coffee.cut, 'manje'));
  const more = at('Kafa', coffee.less + 1);
  expect(screen.getByText(suggestionSentence(more))).toBeTruthy();
  expect(result().getByText(text.resultEmpty)).toBeTruthy(); // not accepted yet
  tap(text.acceptLabel('Kafa'));
  expect(screen.getByText(acceptedSentence(more))).toBeTruthy();
  expect(result().getByText(text.missing(shortKm(GOAL - more.saving)))).toBeTruthy();

  // Skipping changes nothing, and can be changed back.
  tap(text.skipLabel('Cigarete'));
  expect(result().getByText(text.missing(shortKm(GOAL - more.saving)))).toBeTruthy();
  tap(text.undoLabel('Cigarete'));
  tap(text.acceptLabel('Cigarete'));
  expect(result().getByText(text.missing(shortKm(GOAL - more.saving - find('Cigarete').saving)))).toBeTruthy();
});

it('asks about a subscription, and says that the app cannot cancel it', async () => {
  show(base);
  await screen.findByText(suggestionSentence(netflix));
  expect(screen.getByText(text.cancelNote)).toBeTruthy();
  tap(text.cancelIt);
  expect(screen.getByText(acceptedSentence(netflix))).toBeTruthy();
  expect(screen.getByText(text.cancelNote)).toBeTruthy();
  expect(result().getByText(text.missing(shortKm(GOAL - netflix.saving)))).toBeTruthy();
  tap(text.undoLabel('Netflix'));
  tap(text.keepIt);
  expect(screen.getByText(text.kept('Netflix'))).toBeTruthy();
  expect(result().getByText(text.resultEmpty)).toBeTruthy();
});

it('remembers the choices in this browser, without names or amounts, and asks again once a habit has changed', async () => {
  const { unmount } = show(base);
  await screen.findByText(suggestionSentence(coffee));
  tap(text.acceptLabel('Kafa'));
  unmount();
  const kept = Object.entries(localStorage).join();
  expect(kept).toContain(OWN);
  expect(kept).not.toMatch(/kaf/i);
  expect(kept).not.toContain(String(coffee.cut.amount));

  const again = show(base);
  expect(await screen.findByText(acceptedSentence(coffee))).toBeTruthy();
  again.unmount();

  // Now they really drink as much as they decided.
  const times = coffee.cut.times! - coffee.less;
  const changed = { ...coffee.cut, times, max: times, suggested: Math.max(1, Math.floor(times / 2)) };
  show({ ...base, goal: null, facts: { ...facts, cuts: facts.cuts.map((cut) => (cut.id === changed.id ? changed : cut)) } });
  expect(await screen.findByRole('button', { name: text.acceptLabel('Kafa') })).toBeTruthy();
});

it('says what is missing with too little data, and asks nothing', async () => {
  const { calls } = show({ ...base, goal: null, facts: { status: 'not_enough', days: 12, expenses: 8 } });
  expect(await screen.findByText(text.tooEarly)).toBeTruthy();
  expect(screen.getByText('12 od 30')).toBeTruthy();
  expect(screen.getByText('8 od 20')).toBeTruthy();
  expect(screen.queryByRole('button', { name: text.change })).toBeNull();
  expect(calls.filter((call) => call.startsWith('POST'))).toEqual([]);
});

it('still lets me change a goal with too little data, because it lowers the budget', async () => {
  const sent: unknown[] = [];
  show({ ...base, facts: { status: 'not_enough', days: 200, expenses: 3 } }, { [`PATCH /spaces/${OWN}`]: (body) => (sent.push(body), ANA.spaces[0]!) });
  fireEvent.click(await screen.findByRole('button', { name: text.change }));
  fireEvent.change(await screen.findByLabelText(text.goalAmount), { target: { value: '' } });
  await waitFor(() => fireEvent.click(screen.getByRole('button', { name: bs.common.save })));
  await waitFor(() => expect(sent).toEqual([{ savingsGoal: null }]));
});

it('says what is possible when the goal is too high', async () => {
  show({ ...base, goal: 200_000 });
  expect(await screen.findByText(text.tooHigh(shortKm(facts.possible)))).toBeTruthy();
});

it('saves a chosen goal as whole feninga', async () => {
  const sent: unknown[] = [];
  show({ ...base, goal: null }, { [`PATCH /spaces/${OWN}`]: (body) => (sent.push(body), ANA.spaces[0]!) });
  fireEvent.click(await screen.findByRole('button', { name: '150 KM' }));
  await waitFor(() => expect(sent).toEqual([{ savingsGoal: 15_000 }]));
  await waitFor(() => expect(button(text.otherGoal).disabled).toBe(false));
  tap(text.otherGoal);
  fireEvent.change(await screen.findByLabelText(text.goalAmount), { target: { value: '80,50' } });
  await waitFor(() => fireEvent.click(screen.getByRole('button', { name: bs.common.save })));
  await waitFor(() => expect(sent[1]).toEqual({ savingsGoal: 8050 }));
});

it('gives a member of a group no way to change the goal, but the same suggestions', async () => {
  show(base, {}, { ...ANA, currentSpaceId: HOUSE.id });
  expect(await screen.findByText(text.groupGoal(shortKm(GOAL)))).toBeTruthy();
  expect(screen.queryByRole('button', { name: '150 KM' })).toBeNull();
  expect(button(text.acceptLabel('Kafa'))).toBeTruthy();
});

const own = ownAdvice(first, GOAL)!;
const advice: Advice = { noticed: { id: coffee.cut.id, text: 'Šta se izdvaja.' }, start: { id: coffee.cut.id, less: coffee.less + 1, text: 'Čime početi.' }, why: 'Zašto baš to.', writtenOn: '2026-12-22' };

it('asks for the advice of the week by itself, sends nothing with it, and starts the suggestion from the same number', async () => {
  const sent: unknown[] = [];
  const { promise, finish } = later<object>();
  const { calls } = show({ ...base, canWrite: true }, { [`POST /spaces/${OWN}/advice`]: (body) => (sent.push(body), promise) });
  expect(await screen.findByText(text.advice.writing)).toBeTruthy();
  expect(screen.queryByText(own.noticed)).toBeNull();
  finish({ advice });
  expect(await screen.findByText('Šta se izdvaja.')).toBeTruthy();
  expect(screen.getByText(text.advice.writtenOn('22.12.2026.'))).toBeTruthy();
  expect(screen.getByText(suggestionSentence(at('Kafa', coffee.less + 1)))).toBeTruthy();
  expect(sent).toEqual([undefined]);
  expect(calls.filter((call) => call.startsWith('POST'))).toHaveLength(1);
});

it.each(['ai_unavailable', 'ai_failed', 'ai_daily_limit'])('shows the advice of our own code after "%s"', async (code) => {
  show({ ...base, canWrite: true }, { [`POST /spaces/${OWN}/advice`]: code });
  expect(await screen.findByText(own.noticed)).toBeTruthy();
  expect(screen.getByText(own.start)).toBeTruthy();
  expect(screen.getByText(text.advice.own)).toBeTruthy();
});

it('asks for nothing in the middle of the week', async () => {
  const { calls } = show(base);
  expect(await screen.findByText(own.noticed)).toBeTruthy();
  expect(calls.filter((call) => call.startsWith('POST'))).toEqual([]);
});
