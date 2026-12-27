'use client';

import { formatKm, type ExpenseInput } from '@money-tracker/shared';
import { ArrowRight, Check, Sparkles } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { CategoryIcon } from '@/components/app/category-icon';
import { LinkButton } from '@/components/link-button';
import { Button } from '@/components/ui/button';
import { draftOfSuggestion, readDraft, totalOf } from '@/features/expenses/expense-draft';
import { ExpenseFields } from '@/features/expenses/expense-fields';
import { cn } from '@/lib/utils';
import { bs, site } from '@/text/bs';
import { answers, type Answer } from './answers';
import { sum, type DemoExpense } from './data';
import { DEMO_LINKS, DemoFrame } from './demo-frame';
import { useDemo } from './demo-provider';

const text = site.demo;

export function DemoAdd() {
  const { add } = useDemo();
  const [chosen, setChosen] = useState<Answer | null>(null);
  const [added, setAdded] = useState<DemoExpense[] | null>(null);
  const firstRef = useRef<HTMLButtonElement>(null);

  return (
    <DemoFrame current="add" title={text.addTitle}>
      <p className="max-w-[60ch] pb-6 text-[17px] leading-7 text-pretty text-foreground/80">{text.addText}</p>
      <div className="grid grid-cols-1 items-start gap-8 lg:grid-cols-[1fr_1.25fr]">
        <section aria-label={text.choose}>
          <h2 className="pb-3 text-[17px] font-medium">{text.choose}</h2>
          <ul className="grid grid-cols-1 gap-2.5 md:grid-cols-2 lg:grid-cols-1">
            {answers.map((answer, index) => {
              const active = chosen === answer;
              return (
                <li key={answer.sentence}>
                  <button
                    ref={index === 0 ? firstRef : undefined}
                    type="button"
                    aria-pressed={active}
                    onClick={() => {
                      setChosen(answer);
                      setAdded(null);
                    }}
                    className={cn(
                      'flex min-h-14 w-full items-center gap-3 rounded-2xl border bg-card px-4 py-3 text-left text-[17px] outline-none hover:border-mint/50 focus-visible:ring-3 focus-visible:ring-ring',
                      active && 'border-mint/60 bg-[#14241c]',
                    )}
                  >
                    <span className="flex-1">{answer.sentence}</span>
                    <ArrowRight className={cn('size-5 shrink-0', active ? 'text-mint' : 'text-muted-foreground')} aria-hidden />
                  </button>
                </li>
              );
            })}
          </ul>
        </section>
        {added ? (
          <Added
            expenses={added}
            onAnother={() => {
              setAdded(null);
              setChosen(null);
              firstRef.current?.focus();
            }}
          />
        ) : chosen ? (
          <DemoPreview key={chosen.sentence} answer={chosen} onConfirm={(inputs) => setAdded(add(inputs))} />
        ) : (
          <div className="flex min-h-72 flex-col items-center justify-center gap-4 rounded-2xl border border-dashed border-sage/25 px-6 py-10 text-center max-lg:min-h-48">
            <span className="grid size-14 place-items-center rounded-full bg-mint/12 text-mint">
              <Sparkles className="size-6" aria-hidden />
            </span>
            <p className="max-w-[30ch] text-[17px] leading-7 text-pretty text-muted-foreground">{text.empty}</p>
          </div>
        )}
      </div>
    </DemoFrame>
  );
}

function DemoPreview({ answer, onConfirm }: { answer: Answer; onConfirm: (inputs: ExpenseInput[]) => void }) {
  const [rows, setRows] = useState(() => answer.expenses.map((expense) => ({ ...draftOfSuggestion(expense), calculation: expense.calculation })));
  const formRef = useRef<HTMLFormElement>(null);
  const titleRef = useRef<HTMLHeadingElement>(null);
  const { total, complete } = totalOf(rows.map(({ draft }) => draft));

  // The keyboard and screen readers continue at the answer. On a phone it is below the sentences, so the page moves there.
  useEffect(() => {
    titleRef.current?.focus({ preventScroll: true });
    const form = formRef.current;
    if (form && form.getBoundingClientRect().top > window.innerHeight / 2) form.scrollIntoView({ block: 'start' });
  }, []);

  function submit() {
    const inputs: ExpenseInput[] = [];
    const checked = rows.map((row) => {
      const { input, problems } = readDraft(row.draft);
      if (input) inputs.push(input);
      return { ...row, problems: problems ?? {} };
    });
    setRows(checked);
    if (inputs.length === rows.length) onConfirm(inputs);
    else requestAnimationFrame(() => formRef.current?.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus());
  }

  return (
    <form
      ref={formRef}
      noValidate
      className="appear flex scroll-mt-20 flex-col gap-4 rounded-2xl bg-card p-4 md:p-6"
      onSubmit={(event) => {
        event.preventDefault();
        submit();
      }}
    >
      <div className="rounded-xl border border-mint/40 bg-ink/60 px-4 py-3">
        <p className="text-[13px] text-muted-foreground">{text.chosen}</p>
        <p className="pt-0.5 text-lg">{answer.sentence}</p>
      </div>
      <div>
        <h2 ref={titleRef} tabIndex={-1} className="text-lg font-medium outline-none">
          {text.preview}
        </h2>
        <p className="text-[15px] text-muted-foreground">{text.previewText}</p>
      </div>
      {rows.map(({ draft, problems, calculation }, index) => (
        <div key={index} role="group" aria-label={bs.add.row(index + 1)} className={cn('flex gap-4 rounded-2xl border p-4', problems.amount && 'border-[#8a7a48] bg-[#2a2616]/40')}>
          {draft.category && <CategoryIcon category={draft.category} className="max-sm:hidden" />}
          <div className="grid min-w-0 flex-1 grid-cols-1 gap-4 sm:grid-cols-2">
            <ExpenseFields
              draft={draft}
              problems={problems}
              amountNote={calculation ? bs.add.calculation(calculation.quantity, formatKm(calculation.price)) : undefined}
              onChange={(change) =>
                setRows((old) =>
                  old.map((row, at) => {
                    if (at !== index) return row;
                    const left = { ...row.problems };
                    for (const field of Object.keys(change) as (keyof typeof change)[]) delete left[field];
                    const recalculated = change.amount !== undefined || change.currency !== undefined;
                    return { draft: { ...row.draft, ...change }, problems: left, calculation: recalculated ? null : row.calculation };
                  }),
                )
              }
            />
          </div>
        </div>
      ))}
      <div aria-live="polite" className="pt-1">
        <p className="flex justify-between text-[17px] font-medium">
          <span>{bs.add.total}</span> <span className="tabular-nums">{total}</span>
        </p>
        {!complete && <p className="text-[15px] text-muted-foreground">{bs.add.totalIncomplete}</p>}
      </div>
      <Button type="submit" className="h-13! rounded-full text-base">
        {text.confirm}
      </Button>
    </form>
  );
}

function Added({ expenses, onAnother }: { expenses: DemoExpense[]; onAnother: () => void }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => ref.current?.focus(), []);
  return (
    <div ref={ref} tabIndex={-1} role="status" className="appear panel flex flex-col items-center px-6 pt-10 pb-8 text-center outline-none">
      <div aria-hidden className="absolute top-5 left-1/2 w-[640px] -translate-x-1/2 opacity-90">
        <div className="glow-ring inset-0" />
        <div className="aspect-square" />
      </div>
      <span className="relative mt-28 grid size-14 place-items-center rounded-full bg-mint text-ink">
        <Check className="size-7" strokeWidth={3} aria-hidden />
      </span>
      <p className="relative max-w-[34ch] pt-5 pb-7 text-lg leading-7 text-pretty">{text.added(expenses.map(({ item }) => item).join(', '), formatKm(sum(expenses)))}</p>
      <div className="relative flex w-full flex-col justify-center gap-3 sm:flex-row">
        <LinkButton href={DEMO_LINKS.home} className="h-13! rounded-full px-6 text-base">
          {text.seeHome}
        </LinkButton>
        <Button variant="secondary" className="h-13! rounded-full px-6 text-base" onClick={onAnother}>
          {text.another}
        </Button>
      </div>
    </div>
  );
}
