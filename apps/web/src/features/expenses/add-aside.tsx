import { type Expense, type Summary } from '@money-tracker/shared';
import { BigAmount } from '@/components/app/amount';
import { SectionCard } from '@/components/app/section-card';
import { Skeleton } from '@/components/message';
import { budgetSentence, bs } from '@/text/bs';
import { ExpenseRow } from './expense-row';

/**
 * Beside "Dodaj trošak" on a computer, where there is room: how much was spent today, how much still can be, and what
 * is already written down, so that nothing is added twice.
 */
export function AddAside({ summary, latest, showAuthor, today }: { summary?: Pick<Summary, 'today' | 'budget'>; latest?: Expense[]; showAuthor: boolean; today: string }) {
  return (
    <aside aria-label={bs.add.beside} className="hidden min-w-0 flex-col gap-5 lg:flex">
      <SectionCard title={bs.home.today}>
        <div className="@container">{summary ? <BigAmount amount={summary.today} fit={36} className="leading-none" /> : <span className="pulse block h-9 w-32 rounded-xl bg-muted" />}</div>
        {summary?.budget && <p className="text-[1rem] leading-6 text-pretty text-muted-foreground">{budgetSentence(summary.budget, today)}</p>}
      </SectionCard>
      <SectionCard quiet title={bs.home.latest}>
        {!latest ? (
          <Skeleton rows={5} />
        ) : latest.length === 0 ? (
          <p className="text-muted-foreground">{bs.home.nothingYet}</p>
        ) : (
          <ul className="-my-2">
            {latest.map((expense) => (
              <li key={expense.id}>
                <ExpenseRow expense={expense} showAuthor={showAuthor} today={today} />
              </li>
            ))}
          </ul>
        )}
      </SectionCard>
    </aside>
  );
}
