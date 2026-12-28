'use client';

import { ENOUGH_DAYS, ENOUGH_EXPENSES, firstSuggestions, formatDate, formatKm, type ReadySavings, type Savings } from '@money-tracker/shared';
import { Check, Pencil } from 'lucide-react';
import { useState, type ReactNode } from 'react';
import { CountingAmount } from '@/components/app/counting-amount';
import { ErrorMessage } from '@/components/message';
import { Button } from '@/components/ui/button';
import { useAction } from '@/lib/use-action';
import { cn } from '@/lib/utils';
import { bs, shortKm, unbroken } from '@/text/bs';
import { GoalDialog } from './goal-dialog';
import { ownAdvice } from './own-advice';
import { SavingsFactCards } from './savings-facts';
import { SuggestionRow } from './suggestion-row';
import { useChoices, type Choices } from './use-choices';

const text = bs.savings;
const GOALS = [5000, 10_000, 15_000, 20_000];
/** More than this at once is a list to work through, not advice. The rest comes with one tap. */
const SHOWN = 4;

/**
 * Uštedi, in the real app and in the demo: one piece of advice, then three steps from top to bottom: the goal, what to
 * do, and what it adds up to. Give it a key with the space, so that choices from one never show up in another.
 */
export function SavingsView({ savings, spaceName, today, storageKey, isWriting = false, isExample = false, onGoal }: { savings: Savings; spaceName: string; today: string; /** Where this browser keeps the choices. Null in the demo. */ storageKey: string | null; /** "Naš savjet" is being written. */ isWriting?: boolean; isExample?: boolean; /** Only for the owner of the space. */ onGoal?: (goal: number | null) => Promise<void> }) {
  const { goal, facts } = savings;
  const choices = useChoices(savings, storageKey);
  if (facts.status === 'not_enough') return <NotEnough days={facts.days} expenses={facts.expenses} goal={goal} spaceName={spaceName} onGoal={onGoal} />;
  return (
    <div className="flex flex-col gap-5 pt-3 lg:gap-6">
      <AdviceCard savings={savings} facts={facts} isWriting={isWriting} isExample={isExample} />
      <div className="grid grid-cols-1 items-start gap-5 lg:grid-cols-[minmax(0,1.55fr)_minmax(0,1fr)] lg:gap-6">
        <div className="flex min-w-0 flex-col gap-5 lg:gap-6">
          <GoalStep goal={goal} possible={facts.possible} spaceName={spaceName} onGoal={onGoal} />
          <HowStep choices={choices} isKept={storageKey !== null} />
        </div>
        {facts.cuts.length > 0 && <ResultStep goal={goal} choices={choices} canSetGoal={onGoal !== undefined} />}
      </div>
      <SavingsFactCards facts={facts} today={today} />
    </div>
  );
}

/** "Naš savjet": what stands out, what to change first, and why. Written for this week, or made by our own code. */
function AdviceCard({ savings: { advice, goal }, facts, isWriting, isExample }: { savings: Savings; facts: ReadySavings; isWriting: boolean; isExample: boolean }) {
  const own = ownAdvice(firstSuggestions(facts.cuts, goal), goal);
  const words = advice ? { noticed: advice.noticed.text, start: advice.start.text, why: advice.why } : own;
  return (
    <section aria-labelledby="savjet" aria-busy={isWriting} className="main-card pastel bg-pastel-green p-5 sm:p-7">
      <div className="@container">
      <h2 id="savjet" className="text-[0.9375rem] leading-5 font-semibold text-muted-foreground">
        {text.advice.title}
      </h2>
      {isWriting ? (
        <div className="min-h-44 pt-3">
          <p role="status" className="text-[1.0625rem] leading-7">{text.advice.writing}</p>
          {['w-full', 'w-11/12', 'w-2/3'].map((width) => (
            <span key={width} className={cn('pulse mt-3 block h-5 max-w-[60ch] rounded-lg bg-muted', width)} />
          ))}
        </div>
      ) : words ? (
        <div className={cn('max-w-[64ch] pt-2', advice && 'fade-in')}>
          <p className="text-[min(1.25rem,19cqi)] leading-[1.55] font-semibold tracking-[-0.01em] text-pretty wrap-anywhere sm:text-[1.375rem]">{unbroken(words.noticed)}</p>
          <p className="pt-2.5 text-[1.0625rem] leading-7 text-pretty wrap-anywhere">{unbroken(words.start)}</p>
          <p className="pt-1.5 text-[1.0625rem] leading-7 text-pretty wrap-anywhere">{unbroken(words.why)}</p>
        </div>
      ) : (
        <p className="max-w-[52ch] pt-2 text-[1.125rem] leading-7 font-medium text-pretty">{text.advice.nothing}</p>
      )}
      {!isWriting && <p className="pt-4 text-[0.875rem] leading-5 text-pretty text-muted-foreground">{isExample ? text.advice.demo : advice ? text.advice.writtenOn(formatDate(advice.writtenOn)) : text.advice.own}</p>}
      </div>
    </section>
  );
}

/** A step with its number, so that it is clear where to begin and what comes next. */
function Step({ number, title, note, className, children }: { number: number; title: string; note?: string; className?: string; children: ReactNode }) {
  return (
    <section aria-labelledby={`korak-${number}`} className={cn('layer-high @container min-w-0 rounded-[1.75rem] p-5 sm:p-6', className)}>
      <div className="flex items-start gap-3 @max-[13rem]:flex-col">
        <span aria-hidden className="grid size-8 shrink-0 place-items-center rounded-full bg-primary text-[1rem] font-bold text-primary-foreground">
          {number}
        </span>
        <div className="min-w-0 pt-0.5">
          <h2 id={`korak-${number}`} className="text-[min(1.1875rem,19cqi)] leading-[1.45] font-semibold tracking-[-0.01em] text-balance wrap-anywhere xl:text-[1.25rem]">
            {title}
          </h2>
          {note && <p className="pt-0.5 text-[0.9375rem] leading-6 text-pretty text-muted-foreground">{note}</p>}
        </div>
      </div>
      {children}
    </section>
  );
}

function GoalStep({ goal, possible, spaceName, onGoal }: { goal: number | null; possible: number; spaceName: string; onGoal?: (goal: number | null) => Promise<void> }) {
  const [isOpen, setOpen] = useState(false);
  const { busy, error, run } = useAction();
  const isOwnAmount = goal !== null && !GOALS.includes(goal);
  const chip = (isOn: boolean) => cn('min-w-0 rounded-full px-[min(1.25rem,8cqi)] text-[1.0625rem] font-semibold', isOn && 'outline-2 outline-offset-2 outline-mint');
  return (
    <Step number={1} title={text.goalStep} note={onGoal ? text.goalNote : goal === null ? text.noGroupGoal : text.groupGoal(shortKm(goal))}>
      {onGoal && (
        <div role="group" aria-labelledby="korak-1" className="flex flex-wrap gap-2.5 pt-4">
          {GOALS.map((amount) => (
            <Button key={amount} variant={goal === amount ? 'default' : 'outline'} className={chip(goal === amount)} aria-pressed={goal === amount} disabled={busy} onClick={() => goal !== amount && void run(() => onGoal(amount))}>
              {shortKm(amount)}
            </Button>
          ))}
          <Button variant={isOwnAmount ? 'default' : 'outline'} className={chip(isOwnAmount)} aria-pressed={isOwnAmount} aria-label={isOwnAmount ? `${text.otherGoal}: ${shortKm(goal)}` : undefined} disabled={busy} onClick={() => setOpen(true)}>
            {isOwnAmount ? shortKm(goal) : text.otherGoal} {isOwnAmount && <Pencil aria-hidden />}
          </Button>
        </div>
      )}
      <ErrorMessage error={error} />
      {goal !== null && possible > 0 && possible < goal && <p className="pt-3 text-[1rem] leading-6 text-pretty">{text.tooHigh(shortKm(possible))}</p>}
      {isOpen && onGoal && <GoalDialog goal={goal} spaceName={spaceName} onClose={() => setOpen(false)} onSave={onGoal} />}
    </Step>
  );
}

function HowStep({ choices: { suggestions, change, decide }, isKept }: { choices: Choices; isKept: boolean }) {
  const [isAll, setAll] = useState(false);
  // What was already accepted is never hidden, because it counts in the sum.
  const shown = isAll ? suggestions : suggestions.filter(({ answer }, index) => index < SHOWN || answer === 'yes');
  const hidden = suggestions.length - shown.length;
  return (
    <Step number={2} title={text.howStep} note={suggestions.length === 0 ? text.noCuts : text.howNote}>
      {suggestions.length > 0 && (
        <ul className="flex flex-col gap-3 pt-4 @max-[14rem]:-mx-4">
          {shown.map((suggestion) => (
            <SuggestionRow key={suggestion.cut.id} suggestion={suggestion} onChange={(less) => change(suggestion.cut.id, less)} onAnswer={(answer) => decide(suggestion, answer)} />
          ))}
        </ul>
      )}
      {hidden > 0 && (
        <Button variant="outline" className="mt-4 h-auto! min-h-control w-full rounded-[1.375rem] py-2 whitespace-normal" onClick={() => setAll(true)}>
          {text.more(hidden)}
        </Button>
      )}
      {isKept && suggestions.length > 0 && <p className="pt-4 text-[0.875rem] leading-5 text-pretty text-muted-foreground">{text.keptHere}</p>}
    </Step>
  );
}

/** What everything accepted adds up to. On a computer it stays in view beside the suggestions. */
function ResultStep({ goal, choices: { total, accepted }, canSetGoal }: { goal: number | null; choices: Choices; canSetGoal: boolean }) {
  const isReached = goal !== null && total >= goal;
  return (
    <Step number={3} title={text.resultStep} className="lg:sticky lg:top-[4.75rem]">
      <div aria-live="polite" className="pt-4">
        {accepted === 0 ? (
          <p className="text-[1.0625rem] leading-7 text-pretty">{text.resultEmpty}</p>
        ) : (
          <>
            <p className="text-[1.0625rem] leading-6">{text.result}</p>
            <div className="@container pt-1.5">
              <CountingAmount amount={total} fit={52} className="leading-none" />
            </div>
            <p className="pt-1.5 text-[1.0625rem] leading-6">{text.perMonth}</p>
          </>
        )}
        {goal !== null && (
          <>
            <div aria-hidden className="mt-4 h-4 rounded-full bg-(--track) sunken">
              {total > 0 && <div className="cord h-full min-w-4 rounded-full transition-[width] duration-300 [--cord:var(--fill)]" style={{ width: `${Math.min(100, (total * 100) / goal)}%` }} />}
            </div>
            <p className="flex items-start gap-2 pt-3 text-[1.0625rem] leading-6 font-semibold text-pretty">
              {isReached && <Check className="mt-0.5 size-5 shrink-0" strokeWidth={3} aria-hidden />}
              {isReached ? text.reached(shortKm(goal)) : text.missing(shortKm(goal - total))}
            </p>
          </>
        )}
        {goal === null && canSetGoal && <p className="pt-3 text-[0.9375rem] leading-6 text-pretty text-muted-foreground">{text.noGoalYet}</p>}
      </div>
    </Step>
  );
}

/** Says exactly what is missing, instead of giving weak advice. */
function NotEnough({ days, expenses, goal, spaceName, onGoal }: { days: number; expenses: number; goal: number | null; spaceName: string; onGoal?: (goal: number | null) => Promise<void> }) {
  const [isOpen, setOpen] = useState(false);
  return (
    <section className="main-card pastel mt-3 bg-pastel-green p-5 sm:p-8">
      <h2 className="text-[1.5rem] leading-8 font-bold tracking-[-0.02em] text-balance">{text.tooEarly}</h2>
      <p className="max-w-[52ch] pt-1.5 text-[1.0625rem] leading-7 text-pretty text-muted-foreground">{text.tooEarlyText}</p>
      <dl className="grid gap-5 pt-6 sm:grid-cols-2 sm:gap-8">
        {([[text.days30, days, ENOUGH_DAYS], [text.expenses20, expenses, ENOUGH_EXPENSES]] as const).map(([label, has, needs]) => (
          <div key={label}>
            <div className="flex items-baseline justify-between gap-3">
              <dt>{label}</dt>
              <dd className="font-semibold tabular-nums">{text.outOf(Math.min(has, needs), needs)}</dd>
            </div>
            <div aria-hidden className="mt-2 h-3.5 rounded-full bg-(--track) sunken">
              {has > 0 && <div className="cord h-full min-w-3.5 rounded-full [--cord:var(--fill)]" style={{ width: `${Math.min(100, (has * 100) / needs)}%` }} />}
            </div>
          </div>
        ))}
      </dl>
      {/* The goal still lowers what can be spent today, so it must stay possible to change it. */}
      {goal !== null && (
        <div className="flex flex-wrap items-center justify-between gap-3 pt-6">
          <p className="text-[1.0625rem] leading-6 font-semibold">{text.goalNow(formatKm(goal))}</p>
          {onGoal && (
            <Button variant="outline" className="rounded-full" onClick={() => setOpen(true)}>
              <Pencil aria-hidden /> {text.change}
            </Button>
          )}
        </div>
      )}
      {isOpen && onGoal && <GoalDialog goal={goal} spaceName={spaceName} onClose={() => setOpen(false)} onSave={onGoal} />}
    </section>
  );
}
