'use client';

import type { ExpenseInput } from '@money-tracker/shared';
import { createContext, useContext, useRef, useState, type ReactNode } from 'react';
import { demoExpenses, type DemoExpense } from './data';
import { putBack, replace, toDemoExpense, without } from './list';

interface Demo {
  expenses: DemoExpense[];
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
  const [expenses, setExpenses] = useState(demoExpenses);
  const nextId = useRef(1);

  const demo: Demo = {
    expenses,
    changed: expenses !== demoExpenses,
    add: (inputs) => {
      const added = inputs.map((input) => toDemoExpense(input, `novi-${nextId.current++}`));
      setExpenses((old) => [...old, ...added]);
      return added;
    },
    change: (id, input) => setExpenses((old) => replace(old, toDemoExpense(input, id))),
    remove: (expense) => {
      const index = expenses.findIndex(({ id }) => id === expense.id);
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
