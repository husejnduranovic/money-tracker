'use client';

import type { ExpenseInput } from '@money-tracker/shared';
import { createContext, useContext, useRef, useState, type ReactNode } from 'react';
import { site } from '@/text/bs';
import { demoExpenses, inSpace, type DemoExpense, type DemoSpaceId } from './data';
import { putBack, replace, toDemoExpense, without } from './list';

interface Demo {
  /** Every expense, for the cards of all spaces. */
  all: DemoExpense[];
  /** The expenses of the open space. */
  expenses: DemoExpense[];
  spaceId: DemoSpaceId;
  openSpace: (id: DemoSpaceId) => void;
  changed: boolean;
  add: (inputs: ExpenseInput[]) => DemoExpense[];
  change: (id: string, input: ExpenseInput) => void;
  /** Returns how to put it back. */
  remove: (expense: DemoExpense) => () => void;
  reset: () => void;
}

const DemoContext = createContext<Demo | null>(null);

/** Holds the invented expenses while the demo is open. Nothing is sent or saved, and a reload starts over. */
export function DemoProvider({ children }: { children: ReactNode }) {
  const [all, setExpenses] = useState(demoExpenses);
  const [spaceId, openSpace] = useState<DemoSpaceId>('privatno');
  const nextId = useRef(1);

  const demo: Demo = {
    all,
    expenses: inSpace(all, spaceId),
    spaceId,
    openSpace,
    changed: all !== demoExpenses,
    add: (inputs) => {
      const added = inputs.map((input) => toDemoExpense(input, `novi-${nextId.current++}`, spaceId, spaceId === 'privatno' ? undefined : site.app.groups.people.amra));
      setExpenses((old) => [...old, ...added]);
      return added;
    },
    change: (id, input) => 
      setExpenses((old) => {
        const before = old.find((expense) => expense.id === id);
        return before ? replace(old, toDemoExpense(input, id, before.space, before.by)) : old;
      }),
    remove: (expense) => {
      const index = all.findIndex(({ id }) => id === expense.id);
      setExpenses((old) => without(old, expense.id));
      return () => setExpenses((old) => putBack(old, expense, index));
    },
    reset: () => setExpenses(demoExpenses),
  };
  return <DemoContext value={demo}>{children}</DemoContext>;
}

export function useDemo(): Demo {
  const demo = useContext(DemoContext);
  if (!demo) throw new Error('useDemo needs DemoProvider');
  return demo;
}
