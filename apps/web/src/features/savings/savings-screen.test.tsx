// @vitest-environment jsdom
import { applyChoices, formatKm, planFor, type Advice, type ReadySavings, type Savings } from '@money-tracker/shared';
import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { SWRConfig } from 'swr';
import { afterEach, expect, it, vi } from 'vitest';
import { inSpace, demoExpenses, savingsOf } from '@/features/demo/data';
import { SessionProvider } from '@/features/session/session';
import { ANA, fakeApi, HOUSE } from '@/test/fake-api';
import { bs, habitChange } from '@/text/bs';
import { SavingsScreen } from './savings-screen';

vi.mock('next/navigation', () => import('@/test/fake-navigation'));
afterEach(() => vi.unstubAllGlobals());

const text = bs.savings;
const OWN = ANA.currentSpaceId;
const GOAL = 6000;
const all = savingsOf(inSpace(demoExpenses, 'privatno'), GOAL).facts as ReadySavings;
// Three cuts are enough here, and searching by role is slow with more.
const facts = { ...all, cuts: all.cuts.filter(({ name }) => ['Kafa', 'Cigarete', 'Netflix'].includes(name ?? '')) };
const start = applyChoices(facts.cuts, planFor(facts.cuts, GOAL));
const coffee = start.cuts.find(({ cut }) => cut.name === 'Kafa')!;

function show(savings: Savings, answers: Parameters<typeof fakeApi>[0] = {}, me = ANA) {
  const api = fakeApi({ 'GET /me': me, [`GET /spaces/${me.currentSpaceId}/savings`]: savings, ...answers });
  render(<SWRConfig value={{ provider: () => new Map() }}><SessionProvider><SavingsScreen /></SessionProvider></SWRConfig>);
  return api;
}
const plan = () => within(screen.getByRole('region', { name: text.plan }));
const slider = () => screen.getByRole<HTMLInputElement>('slider', { name: text.howFar('Kafa') });

it('updates the saving and the total at once when a cut is changed', async () => {
  show({ goal: GOAL, facts, advice: null });
  await screen.findByRole('heading', { name: 'Kafa' });
  expect(plan().getByText(text.reached)).toBeTruthy();
  expect(screen.getByText(habitChange(9, 9 - coffee.less))).toBeTruthy();

  fireEvent.click(screen.getByRole('button', { name: text.moreCut('Kafa') }));
  const next = applyChoices(facts.cuts, [...planFor(facts.cuts, GOAL).filter(({ id }) => id !== coffee.cut.id), { id: coffee.cut.id, less: coffee.less + 1 }]);
  expect(next.total).toBeGreaterThan(start.total);
  expect(screen.getByText(habitChange(9, 9 - coffee.less - 1))).toBeTruthy();
  expect(plan().getByText(formatKm(facts.total - next.total))).toBeTruthy();

  // Without coffee the plan is under the goal, and says by how much.
  fireEvent.change(slider(), { target: { value: '0' } });
  expect(plan().getByText(text.missing(formatKm(GOAL - (start.total - coffee.saving))))).toBeTruthy();
  expect(screen.getByRole<HTMLButtonElement>('button', { name: text.lessCut('Kafa') }).disabled).toBe(true);

  fireEvent.click(screen.getByRole('button', { name: text.reset }));
  expect(plan().getByText(text.reached)).toBeTruthy();
});

it('says what is missing with too little data, and asks nothing', async () => {
  show({ goal: null, facts: { status: 'not_enough', days: 12, expenses: 8 }, advice: null });
  expect(await screen.findByText(text.tooEarly)).toBeTruthy();
  expect(screen.getByText('12 od 30')).toBeTruthy();
  expect(screen.getByText('8 od 20')).toBeTruthy();
  expect(screen.queryByRole('button', { name: text.explain })).toBeNull();
  expect(screen.queryByRole('button', { name: text.change })).toBeNull();
});

it('still lets me change a goal with too little data, because it lowers the budget', async () => {
  const sent: unknown[] = [];
  show({ goal: GOAL, facts: { status: 'not_enough', days: 200, expenses: 3 }, advice: null }, { [`PATCH /spaces/${OWN}`]: (body) => (sent.push(body), ANA.spaces[0]!) });
  expect(await screen.findByText(text.goalNow(formatKm(GOAL)))).toBeTruthy();
  fireEvent.click(screen.getByRole('button', { name: text.change }));
  fireEvent.change(await screen.findByLabelText(text.goalAmount), { target: { value: '' } });
  await waitFor(() => fireEvent.click(screen.getByRole('button', { name: bs.common.save })));
  await waitFor(() => expect(sent).toEqual([{ savingsGoal: null }]));
});

it('says what is possible when the goal is too high', async () => {
  show({ goal: 200_000, facts, advice: null });
  expect(await screen.findByText(text.tooHigh(formatKm(facts.possible)))).toBeTruthy();
});

it('saves a chosen goal as whole feninga', async () => {
  const sent: unknown[] = [];
  show({ goal: null, facts, advice: null }, { [`PATCH /spaces/${OWN}`]: (body) => (sent.push(body), ANA.spaces[0]!) });
  fireEvent.click(await screen.findByRole('button', { name: '150 KM' }));
  await waitFor(() => expect(sent).toEqual([{ savingsGoal: 15_000 }]));
  fireEvent.click(screen.getByRole('button', { name: text.otherGoal }));
  fireEvent.change(await screen.findByLabelText(text.goalAmount), { target: { value: '80,50' } });
  await waitFor(() => fireEvent.click(screen.getByRole('button', { name: bs.common.save })));
  await waitFor(() => expect(sent[1]).toEqual({ savingsGoal: 8050 }));
});

it('gives a member of a group no way to change the goal', async () => {
  show({ goal: GOAL, facts, advice: null }, {}, { ...ANA, currentSpaceId: HOUSE.id });
  await screen.findByRole('heading', { name: 'Kafa' });
  expect(screen.queryByRole('button', { name: text.change })).toBeNull();
});

const choices = start.cuts.filter(({ saving }) => saving > 0).map(({ cut, less }) => ({ id: cut.id, less }));
const advice: Advice = { intro: 'Uvod.', steps: choices.map(({ id }) => ({ id, text: `Korak ${id}.` })), closing: 'Kraj.', goal: GOAL, choices };

it('sends only the choices, and hides the words as soon as the plan is different', async () => {
  const sent: unknown[] = [];
  // Someone else added an expense in the meantime. The page then shows the new numbers beside the words.
  const newer = { ...facts, total: facts.total + 100 };
  let saved: Savings = { goal: GOAL, facts, advice: null };
  show(saved, {
    [`GET /spaces/${OWN}/savings`]: () => saved,
    [`POST /spaces/${OWN}/advice`]: (body) => {
      sent.push(body);
      saved = { goal: GOAL, facts: newer, advice };
      return advice;
    },
  });
  fireEvent.click(await screen.findByRole('button', { name: text.explain }));
  expect(await screen.findByText('Uvod.')).toBeTruthy();
  expect(sent).toEqual([{ choices }]);
  expect(plan().getByText(formatKm(newer.total))).toBeTruthy();
  fireEvent.click(screen.getByRole('button', { name: text.moreCut('Kafa') }));
  expect(screen.queryByText('Uvod.')).toBeNull();
  fireEvent.click(screen.getByRole('button', { name: text.reset }));
  expect(screen.getByText('Uvod.')).toBeTruthy();
});

it('keeps the plan when the explanation fails', async () => {
  show({ goal: GOAL, facts, advice: null }, { [`POST /spaces/${OWN}/advice`]: 'ai_daily_limit' });
  fireEvent.click(await screen.findByRole('button', { name: text.moreCut('Kafa') }));
  fireEvent.click(screen.getByRole('button', { name: text.explain }));
  expect(await screen.findByText(text.explainProblems.ai_daily_limit)).toBeTruthy();
  expect(slider().value).toBe(String(coffee.less + 1));
});
