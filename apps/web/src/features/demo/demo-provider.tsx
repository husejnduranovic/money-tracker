'use client';

import type { ExpenseInput } from '@money-tracker/shared';
import { createContext, useContext, useRef, useState, type ReactNode } from 'react';
import { demoExpenses, demoGoals, inSpace, type DemoExpense, type DemoSpaceId } from './data';
import { replace, toDemoExpense, without } from './list';

interface Demo {
  /** Every expense, for the cards of all spaces. */
  all: DemoExpense[];
  /** The expenses of the open space. */
  expenses: DemoExpense[];
  spaceId: DemoSpaceId;
  openSpace: (id: DemoSpaceId) => void;
  /** The savings goal of every space. */
  goals: Record<DemoSpaceId, number | null>;
  setGoal: (goal: number | null) => void;
  changed: boolean;
  add: (inputs: ExpenseInput[]) => DemoExpense[];
  change: (id: string, input: ExpenseInput) => void;
  remove: (id: string) => void;
  reset: () => void;
}

const DemoContext = createContext<Demo | null>(null);

/** Holds the invented expenses while the demo is open. Nothing is sent or saved, and a reload starts over. */
export function DemoProvider({ children }: { children: ReactNode }) {
  const [all, setExpenses] = useState(demoExpenses);
  const [spaceId, openSpace] = useState<DemoSpaceId>('privatno');
  const [goals, setGoals] = useState(demoGoals);
  const nextId = useRef(1);

  const demo: Demo = {
    all,
    expenses: inSpace(all, spaceId),
    spaceId,
    openSpace,
    goals,
    setGoal: (goal) => setGoals((old) => ({ ...old, [spaceId]: goal })),
    changed: all !== demoExpenses || goals !== demoGoals,
    add: (inputs) => {
      const added = inputs.map((input) => toDemoExpense(input, `novi-${nextId.current++}`, spaceId));
      setExpenses((old) => [...old, ...added]);
      return added;
    },
    change: (id, input) =>
      setExpenses((old) => {
        const before = old.find((expense) => expense.id === id);
        return before ? replace(old, toDemoExpense(input, id, before.spaceId)) : old;
      }),
    remove: (id) => setExpenses((old) => without(old, id)),
    reset: () => {
      setExpenses(demoExpenses);
      setGoals(demoGoals);
    },
  };
  return <DemoContext value={demo}>{children}</DemoContext>;
}

export function useDemo(): Demo {
  const demo = useContext(DemoContext);
  if (!demo) throw new Error('useDemo needs DemoProvider');
  return demo;
}
