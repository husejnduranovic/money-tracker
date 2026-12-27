'use client';

import { cleanName, formatKm, type Category } from '@money-tracker/shared';
import { Pencil, Trash2 } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { Km } from '@/components/app/amount';
import { Row } from '@/components/app/rows';
import { CategoryBars } from '@/components/app/tiles';
import { Button } from '@/components/ui/button';
import { amountToDraft, DemoEdit } from './demo-edit';
import { CategoryFilter, MonthCard } from '@/features/expenses/month-parts';
import { bs, dayLabel, site } from '@/text/bs';
import { inMonth, sum, TODAY, totalsByCategory, type DemoExpense } from './data';
import { DemoFrame } from './demo-frame';
import { useDemo } from './demo-provider';
import { byDay } from './list';

const text = site.demo;
const FIRST = '2026-07';
const LAST = '2026-12';

const dayTitle = (date: string) => dayLabel(date, TODAY);
const editButtonId = (id: string) => `promijeni-${id}`;

export function DemoExpenses() {
  const { expenses, changed, change, remove } = useDemo();
  const [month, setMonth] = useState(LAST);
  const [category, setCategory] = useState<Category | ''>('');
  const [editing, setEditing] = useState<string | null>(null);
  const [note, setNote] = useState<{ text: string; undo?: () => void } | null>(null);
  const undoRef = useRef<HTMLButtonElement>(null);

  // The deleted row had the focus, so the keyboard continues at "Vrati".
  useEffect(() => {
    if (note?.undo) undoRef.current?.focus();
  }, [note]);

  const all = inMonth(expenses, month);
  const total = sum(all);
  const categories = totalsByCategory(all);
  const days = byDay(expenses, month, category);

  function close(id: string) {
    setEditing(null);
    requestAnimationFrame(() => document.getElementById(editButtonId(id))?.focus());
  }

  function erase(expense: DemoExpense) {
    const putBack = remove(expense);
    setEditing(null);
    setNote({
      text: text.removed(expense.item),
      undo: () => {
        putBack();
        setNote(null);
      },
    });
  }

  function show(change: () => void) {
    change();
    setEditing(null);
    setNote(null);
  }

  return (
    <DemoFrame current="expenses" title={bs.expenses.title}>
      <div className="grid grid-cols-1 items-start gap-5 md:grid-cols-[1.5fr_1fr]">
        <div className="flex min-w-0 flex-col gap-5 md:sticky md:top-20 md:order-2">
          <MonthCard month={month} first={FIRST} last={LAST} onChange={(next) => show(() => setMonth(next))} selected={{ total, categories }} />
          <section className="layer hidden rounded-[1.75rem] p-6 md:block">
            <h2 className="pb-4 text-[1.1875rem] leading-6 font-semibold tracking-[-0.01em]">{bs.expenses.byCategory}</h2>
            <CategoryBars categories={categories} total={total} all />
          </section>
        </div>

        <div className="min-w-0">
          <div className="pb-4">
            <CategoryFilter categories={categories} chosen={category} onChange={(next) => show(() => setCategory(next))} />
          </div>
          <div role="status" className="not-empty:mb-5">
            {/* After "Kreni ispočetka" there is nothing to put back. */}
            {note && changed && (
              <div className="appear flex min-h-14 items-center justify-between gap-3 rounded-2xl border border-mint/35 bg-chosen py-1.5 pr-2 pl-4 text-[0.9375rem]">
                <p className="min-w-0 wrap-anywhere">{note.text}</p>
                {note.undo && (
                  <Button ref={undoRef} variant="ghost" className="rounded-full text-[0.9375rem] text-mint" onClick={note.undo}>
                    {text.undo}
                  </Button>
                )}
              </div>
            )}
          </div>
          {days.length === 0 && <p className="rounded-2xl border border-dashed border-sage/25 px-5 py-10 text-center text-pretty text-muted-foreground">{text.emptyList}</p>}
          <div className="flex flex-col gap-6">
            {days.map(([date, list]) => (
              <section key={date} aria-label={dayTitle(date)}>
                <h3 className="flex flex-wrap justify-between gap-x-3 px-1 pb-2 text-[0.9375rem] text-muted-foreground tabular-nums">
                  {dayTitle(date)} <Km amount={sum(list)} className="ml-auto text-right" />
                </h3>
                <ul className="layer divide-y divide-sage/10 rounded-[1.5rem]">
                  {list.map((expense) => (
                    <li key={expense.id}>
                      {editing === expense.id ? (
                        <DemoEdit
                          start={amountToDraft(expense)}
                          onCancel={() => close(expense.id)}
                          onDelete={() => erase(expense)}
                          onSave={(input) => {
                            change(expense.id, input);
                            setNote({ text: text.changed(input.item) });
                            close(expense.id);
                          }}
                        />
                      ) : (
                        <div className="flex items-center pr-1.5">
                          <button
                            id={editButtonId(expense.id)}
                            type="button"
                            aria-label={text.edit(`${expense.item}, ${formatKm(expense.amount)}`)}
                            onClick={() => {
                              setEditing(expense.id);
                              setNote(null);
                            }}
                            className="group flex min-w-0 flex-1 items-center rounded-2xl pl-4 text-left outline-none hover:bg-sage/[0.05] focus-visible:ring-3 focus-visible:ring-ring"
                          >
                            <Row category={expense.category} title={cleanName(expense.item)} detail={[bs.categories[expense.category], expense.spaceId === 'dvoje' && expense.createdBy?.name].filter(Boolean).join(' · ')} amount={expense.amount} className="min-w-0 flex-1 py-3" />
                            <Pencil className="mx-3 size-[18px] shrink-0 text-muted-foreground group-hover:text-mint" aria-hidden />
                          </button>
                          <Button variant="ghost" size="icon" className="hidden rounded-full text-muted-foreground hover:text-destructive md:inline-flex" aria-label={text.remove(expense.item)} onClick={() => erase(expense)}>
                            <Trash2 className="size-[18px]" aria-hidden />
                          </Button>
                        </div>
                      )}
                    </li>
                  ))}
                </ul>
              </section>
            ))}
          </div>
        </div>
      </div>
    </DemoFrame>
  );
}
