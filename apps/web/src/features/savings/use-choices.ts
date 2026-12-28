'use client';

import { cutCode, firstSuggestions, savingOf, type PlannedCut, type Savings } from '@money-tracker/shared';
import { useState } from 'react';
import { z } from 'zod';

// What a person decided about each suggestion. It stays in this browser and is never sent. Only short codes and small
// numbers are kept, never the name of an expense or an amount.

const keptSchema = z.record(
  z.string(),
  z.object({
    answer: z.enum(['yes', 'no']),
    /** habit: how many times a week from now on. Otherwise how many steps less. */
    to: z.number().int().min(0),
  }),
);
type Kept = z.infer<typeof keptSchema>;

export type Answer = 'open' | 'yes' | 'no';
export interface Suggestion extends PlannedCut {
  answer: Answer;
}

function read(key: string | null): Kept {
  try {
    return (key && keptSchema.safeParse(JSON.parse(localStorage.getItem(key) ?? '{}')).data) || {};
  } catch {
    return {}; // no storage in this browser, or something else wrote there
  }
}

function write(key: string | null, kept: Kept): void {
  try {
    if (key) localStorage.setItem(key, JSON.stringify(kept));
  } catch {
    // Without storage the choices last until the page is closed.
  }
}

/** "storageKey" is null in the demo, where nothing is kept. */
export function useChoices({ goal, facts, advice }: Savings, storageKey: string | null) {
  const [kept, setKept] = useState(() => read(storageKey));
  const [moved, setMoved] = useState<Record<string, number>>({});

  const suggestions = (facts.status === 'ready' ? firstSuggestions(facts.cuts, goal) : []).map(({ cut, less: first }): Suggestion => {
    const own = kept[cutCode(cut.id)];
    // Someone who already drinks 5 coffees a week, as they decided, gets asked again instead of being told to stop.
    const less = own && (cut.kind === 'habit' ? cut.times! - own.to : own.to);
    if (own && (own.answer === 'no' || less! > 0)) return planned(cut, own.answer === 'no' ? first : less!, own.answer);
    // The first change from "Naš savjet" goes as far in its suggestion as in the words above it.
    return planned(cut, moved[cut.id] ?? (advice?.start.id === cut.id ? advice.start.less : first), 'open');
  });

  const accepted = suggestions.filter(({ answer }) => answer === 'yes');
  return {
    suggestions,
    accepted: accepted.length,
    total: accepted.reduce((total, { saving }) => total + saving, 0),
    change: (id: string, less: number) => setMoved((old) => ({ ...old, [id]: less })),
    decide: ({ cut, less }: PlannedCut, answer: Answer) => {
      const code = cutCode(cut.id);
      const next: Kept = { ...kept };
      if (answer === 'open') delete next[code];
      else next[code] = { answer, to: cut.kind === 'habit' ? cut.times! - less : less };
      setMoved((old) => ({ ...old, [cut.id]: less })); // "Promijeni" starts from what was chosen
      setKept(next);
      write(storageKey, next);
    },
  };
}
export type Choices = ReturnType<typeof useChoices>;

function planned(cut: PlannedCut['cut'], wanted: number, answer: Answer): Suggestion {
  const less = Math.min(cut.max, Math.max(1, wanted));
  return { cut, less, saving: savingOf(cut, less), answer };
}
