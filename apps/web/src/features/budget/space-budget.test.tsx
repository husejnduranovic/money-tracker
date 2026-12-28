// @vitest-environment jsdom
import { budgetOf, type SpaceSummary } from '@money-tracker/shared';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, expect, it, vi } from 'vitest';
import { ANA, fakeApi, HOUSE } from '@/test/fake-api';
import { bs, budgetSentence } from '@/text/bs';
import { SpaceBudget } from './space-budget';

afterEach(() => vi.unstubAllGlobals());

const TODAY = '2026-12-22';
const OWN: SpaceSummary = ANA.spaces[0]!;
const budget = (spent: number, spentToday = 0, goal = 10_000) => budgetOf({ amount: 100_000, goal, spent, spentToday, today: TODAY });

it('says the approved sentences', () => {
  expect(budgetSentence(budget(64_760, 760), TODAY)).toBe('Danas možeš potrošiti još 18,40 KM.');
  expect(budgetSentence(budget(67_250, 3250), TODAY)).toBe('Danas je potrošeno 6,50 KM više nego što budžet dozvoljava. Od sutra možeš trošiti 25,27 KM na dan.');
  expect(budgetSentence(budget(95_000), TODAY)).toBe('Ostalo je još 50,00 KM, a to je dio za tvoj cilj uštede.');
  expect(budgetSentence(budget(101_200), TODAY)).toBe('Budžet za decembar je potrošen, 12,00 KM preko.');
  expect(budgetSentence(budget(100_000), TODAY)).toBe('Budžet za decembar je potrošen.');
  const lastDay = budgetOf({ amount: 100_000, goal: 0, spent: 99_000, spentToday: 12_000, today: '2026-12-31' });
  expect(budgetSentence(lastDay, '2026-12-31')).toBe('Danas možeš potrošiti još 10,00 KM.');
});

it('saves what the owner types as whole feninga, and an empty field removes the budget', async () => {
  const sent: unknown[] = [];
  fakeApi({ [`PATCH /spaces/${OWN.id}`]: (body) => (sent.push(body), OWN) });
  const { rerender } = render(<SpaceBudget space={OWN} budget={null} today={TODAY} />);
  const save = async (value: string) => {
    fireEvent.change(await screen.findByLabelText(bs.budget.amount), { target: { value } });
    fireEvent.click(screen.getByRole('button', { name: bs.common.save }));
  };
  fireEvent.click(screen.getByRole('button', { name: bs.budget.set }));
  await save('0');
  expect(screen.getByText(bs.budget.problem)).toBeTruthy();
  await save('1.250,50');
  await waitFor(() => expect(sent).toEqual([{ monthlyBudget: 125_050 }]));
  await waitFor(() => expect(screen.queryByRole('alertdialog')).toBeNull());

  rerender(<SpaceBudget space={OWN} budget={budget(0)} today={TODAY} />);
  fireEvent.click(screen.getByRole('button', { name: bs.budget.change }));
  expect((await screen.findByLabelText<HTMLInputElement>(bs.budget.amount)).value).toBe('1000,00');
  await save('');
  await waitFor(() => expect(sent[1]).toEqual({ monthlyBudget: null }));
});

it('gives a member of a group no button', () => {
  const { container, rerender } = render(<SpaceBudget space={HOUSE} budget={null} today={TODAY} />);
  expect(container.textContent).toBe('');
  rerender(<SpaceBudget space={HOUSE} budget={budget(5000)} today={TODAY} />);
  expect(container.textContent).toContain('950,00 KM');
  expect(screen.queryByRole('button')).toBeNull();
});
