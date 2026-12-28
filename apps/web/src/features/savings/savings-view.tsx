'use client';

import { applyChoices, ENOUGH_DAYS, ENOUGH_EXPENSES, formatDate, formatKm, type ReadySavings, type Savings } from '@money-tracker/shared';
import { Check, Pencil } from 'lucide-react';
import { useState, type ReactNode } from 'react';
import { CountingAmount } from '@/components/app/counting-amount';
import { SectionCard } from '@/components/app/section-card';
import { ErrorMessage } from '@/components/message';
import { Button } from '@/components/ui/button';
import { Figure } from '@/features/expenses/month-parts';
import { ListDetails, WordsDetails } from '@/features/details/contents';
import { DetailsSlot, Opens, OpensMark } from '@/features/details/details';
import { useAction } from '@/lib/use-action';
import { cn } from '@/lib/utils';
import { bs, cutName } from '@/text/bs';
import { CutRow } from './cut-row';
import { GoalDialog } from './goal-dialog';
import { SavingsFactCards } from './savings-facts';
import { usePlan, type Plan } from './use-plan';

const text = bs.savings;
const GOALS = [5000, 10_000, 15_000, 20_000];

/**
 * Uštedi, in the real app and in the demo: the goal, the cuts that can lead to it, and the facts behind them. Give it
 * a key with the space and the goal, so that changes to one plan never show up in another.
 */
export function SavingsView({ savings, spaceName, today, onGoal, explain }: { savings: Savings; spaceName: string; today: string; /** Only for the owner of the space. */ onGoal?: (goal: number | null) => Promise<void>; /** The part with "Objasni mi plan". */ explain: (plan: Plan) => ReactNode }) {
  const { goal, facts } = savings;
  const plan = usePlan(savings);
  if (facts.status === 'not_enough') return <NotEnough days={facts.days} expenses={facts.expenses} goal={goal} spaceName={spaceName} onGoal={onGoal} />;
  return (
    <div className="flex flex-col gap-5 pt-3 lg:gap-6">
      <GoalCard goal={goal} plan={plan} facts={facts} spaceName={spaceName} onGoal={onGoal} />
      <DetailsSlot className="layer-high rounded-[1.75rem] p-5 sm:p-6">{(id) => planDetails(id, plan, facts)}</DetailsSlot>
      <div className="flex flex-col gap-6 lg:gap-8">
        <div className="@container/cuts min-w-0">
          {facts.cuts.length === 0 ? (
            <p className="layer rounded-[1.5rem] px-5 py-10 text-center text-pretty text-muted-foreground">{text.noCuts}</p>
          ) : (
            <section aria-labelledby="cuts">
              <div className="flex flex-wrap items-end justify-between gap-x-4 px-1 pb-3">
                <div className="min-w-0 flex-[1_1_16rem]">
                  <h2 id="cuts" className="text-[1.25rem] leading-7 font-semibold tracking-[-0.01em]">
                    {text.cuts}
                  </h2>
                  <p className="pt-0.5 text-[0.9375rem] leading-6 text-pretty text-muted-foreground">{text.cutsText}</p>
                </div>
                {plan.isChanged && (
                  <Button variant="outline" className="rounded-full" onClick={plan.reset}>
                    {text.reset}
                  </Button>
                )}
              </div>
              {/* Two beside each other where there is room, so that the list doesn't get long beside an empty place. */}
              <ul className="grid grid-cols-1 gap-3 @3xl/cuts:grid-cols-2 @3xl/cuts:gap-4">
                {plan.cuts.map((planned) => (
                  <CutRow key={planned.cut.id} planned={planned} onChange={(less) => plan.change(planned.cut.id, less)} />
                ))}
              </ul>
            </section>
          )}
        </div>
        {goal !== null && facts.cuts.length > 0 && <div className="min-w-0">{explain(plan)}</div>}
        <SavingsFactCards facts={facts} today={today} />
      </div>
    </div>
  );
}

/** What the numbers on the main card are made of. */
function planDetails(id: string, plan: Plan, facts: ReadySavings): ReactNode {
  const rows = (list: Plan['cuts']) => list.filter(({ saving }) => saving > 0).map(({ cut, saving }) => ({ label: cutName(cut), amount: saving }));
  if (id === 'plan') return <WordsDetails title={text.plan} amount={plan.total} words={[bs.details.plan]} rows={rows(plan.cuts)} />;
  if (id === 'prijedlozi') return <WordsDetails title={text.possible} amount={facts.possible} words={[bs.details.possible]} rows={rows(applyChoices(facts.cuts, facts.cuts.map((cut) => ({ id: cut.id, less: cut.suggested }))).cuts)} />;
  if (id === 'uz-plan') return <WordsDetails title={text.after} amount={facts.total - plan.total} words={[bs.details.after(formatKm(facts.total), formatKm(plan.total), formatKm(facts.total - plan.total))]} />;
  if (id === '30-dana') return <ListDetails title={text.spent} detail={`${formatDate(facts.from)} – ${formatDate(facts.until)}`} parts={[{ label: '', query: { from: facts.from, until: facts.until } }]} />;
  return null;
}

function GoalCard({ goal, plan, facts, spaceName, onGoal }: { goal: number | null; plan: Plan; facts: ReadySavings; spaceName: string; onGoal?: (goal: number | null) => Promise<void> }) {
  const [isOpen, setOpen] = useState(false);
  const { busy, error, run } = useAction();
  const isReached = goal !== null && plan.total >= goal;
  return (
    <section aria-label={text.plan} className="main-card pastel @container bg-pastel-green p-5 sm:p-7">
      {goal === null ? (
        <>
          <h2 className="text-[1.5rem] leading-8 font-bold tracking-[-0.02em] text-balance">{onGoal ? text.question : text.noGoal}</h2>
          <p className="max-w-[46ch] pt-1.5 text-[1.0625rem] leading-7 text-pretty text-muted-foreground">{onGoal ? text.questionText : text.noGoalText}</p>
          {onGoal && (
            <div className="flex flex-wrap gap-2.5 pt-5">
              {GOALS.map((amount) => (
                <Button key={amount} variant="outline" className="rounded-full px-5 text-[1.0625rem] font-semibold" disabled={busy} onClick={() => void run(() => onGoal(amount))}>
                  {formatKm(amount).replace(',00', '')}
                </Button>
              ))}
              <Button variant="outline" className="rounded-full px-5" disabled={busy} onClick={() => setOpen(true)}>
                {text.otherGoal}
              </Button>
            </div>
          )}
          <ErrorMessage error={error} />
        </>
      ) : (
        <div className="grid gap-x-10 gap-y-5 @2xl:grid-cols-[1.4fr_1fr] @2xl:items-center">
          <div className="min-w-0">
            <div className="flex flex-wrap items-start justify-between gap-x-3 gap-y-2">
              <p className="pt-2 text-[0.9375rem] leading-5 text-muted-foreground">{text.plan}</p>
              {onGoal && (
                <Button variant="outline" className="-mt-1 rounded-full" onClick={() => setOpen(true)}>
                  <Pencil aria-hidden /> {text.change}
                </Button>
              )}
            </div>
            <div className="can-open @container -mx-3 rounded-2xl px-3 py-2">
              <div aria-live="polite">
                <div className="flex items-center gap-2">
                  <CountingAmount amount={plan.total} fit={64} className="min-w-0 leading-none xl:[--big:5rem]" />
                  <OpensMark className="size-6" />
                </div>
                <p className="pt-2 text-[1.0625rem] leading-6 text-muted-foreground">{text.ofGoal(formatKm(goal))}</p>
              </div>
              <Opens id="plan" label={`${text.plan}: ${formatKm(plan.total)}`} />
            </div>
            <div aria-hidden className="mt-4 h-4 rounded-full bg-(--track) sunken">
              {plan.total > 0 && <div className="cord h-full min-w-4 rounded-full transition-[width] duration-300 [--cord:var(--fill)]" style={{ width: `${Math.min(100, (plan.total * 100) / goal)}%` }} />}
            </div>
            <p className="flex items-start gap-2 pt-3 text-[1.0625rem] leading-6 font-semibold text-pretty">
              {isReached && <Check className="mt-0.5 size-5 shrink-0" strokeWidth={3} aria-hidden />}
              {isReached ? text.reached : text.missing(formatKm(goal - plan.total))}
            </p>
            {facts.possible < goal && <p className="pt-1 text-[1rem] leading-6 text-pretty">{text.tooHigh(formatKm(facts.possible))}</p>}
          </div>
          <dl className="pairs gap-2.5">
            <Figure label={text.spent} opens={{ id: '30-dana', value: formatKm(facts.total) }}>{formatKm(facts.total)}</Figure>
            <Figure label={text.after} opens={{ id: 'uz-plan', value: formatKm(facts.total - plan.total) }}>{formatKm(facts.total - plan.total)}</Figure>
            <Figure label={text.possible} opens={{ id: 'prijedlozi', value: formatKm(facts.possible) }} className="col-span-full">
              {formatKm(facts.possible)}
            </Figure>
          </dl>
        </div>
      )}
      {isOpen && onGoal && <GoalDialog goal={goal} spaceName={spaceName} onClose={() => setOpen(false)} onSave={onGoal} />}
    </section>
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

/** The plan in words, next to the names of the cuts they belong to. "isExample": written by the demo, not for this person. */
export function AdviceCard({ advice, plan, isExample = false }: { advice: Pick<NonNullable<Savings['advice']>, 'intro' | 'steps' | 'closing'>; plan: Plan; isExample?: boolean }) {
  return (
    <SectionCard kind="important" title={text.explained} badge={isExample ? text.example.label : undefined} className={isExample ? undefined : 'fade-in'}>
      <p className="max-w-[68ch] text-[1.0625rem] leading-7 text-pretty">{advice.intro}</p>
      <ol className={cn('grid gap-x-8 gap-y-4', advice.steps.length % 3 === 0 ? '@3xl:grid-cols-3' : advice.steps.length > 1 && '@3xl:grid-cols-2')}>
        {advice.steps.map(({ id, text: words }) => {
          const cut = plan.cuts.find((one) => one.cut.id === id)?.cut;
          return (
            <li key={id} className="border-l-2 border-mint/60 pl-4">
              {cut && <p className="font-semibold wrap-anywhere">{cutName(cut)}</p>}
              <p className="leading-7 text-pretty text-foreground/90 wrap-anywhere">{words}</p>
            </li>
          );
        })}
      </ol>
      {advice.closing && <p className="max-w-[68ch] text-[1.0625rem] leading-7 text-pretty">{advice.closing}</p>}
      {!isExample && (
        <p className="flex items-start gap-2 text-[0.875rem] leading-5 text-muted-foreground">
          <Check className="mt-0.5 size-4 shrink-0" aria-hidden /> {text.checked}
        </p>
      )}
    </SectionCard>
  );
}
