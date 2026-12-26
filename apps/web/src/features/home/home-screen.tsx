'use client';

import { expensePageSchema, formatKm, summarySchema } from '@money-tracker/shared';
import { LinkButton } from '@/components/link-button';
import { Empty, LoadError, Loading } from '@/components/message';
import { ExpenseRow } from '@/features/expenses/expense-row';
import { useCurrentSpace } from '@/features/session/session';
import { SpaceSwitcher } from '@/features/session/space-switcher';
import { useApi } from '@/lib/use-api';
import { bs } from '@/text/bs';

export function HomeScreen() {
  const space = useCurrentSpace();
  return (
    <div className="flex max-w-2xl flex-col gap-6">
      <h1 className="text-2xl font-semibold">{bs.home.title}</h1>
      <SpaceSwitcher />
      <Totals spaceId={space.id} />
      <Latest spaceId={space.id} isGroup={space.type === 'group'} />
    </div>
  );
}

function Totals({ spaceId }: { spaceId: string }) {
  const { data, error, mutate } = useApi(summarySchema, `/spaces/${spaceId}/summary`);
  if (!data) return error ? <LoadError error={error} retry={() => void mutate()} /> : <Loading />;
  return (
    <dl className="grid grid-cols-2 gap-3">
      <div className="col-span-2 rounded-lg border p-4">
        <dt className="text-sm text-muted-foreground">{bs.home.today}</dt>
        <dd className="text-2xl font-semibold wrap-anywhere">{formatKm(data.today)}</dd>
      </div>
      <div className="rounded-lg border p-4">
        <dt className="text-sm text-muted-foreground">{bs.home.week}</dt>
        <dd className="font-semibold wrap-anywhere">{formatKm(data.week)}</dd>
      </div>
      <div className="rounded-lg border p-4">
        <dt className="text-sm text-muted-foreground">{bs.home.month}</dt>
        <dd className="font-semibold wrap-anywhere">{formatKm(data.month)}</dd>
      </div>
    </dl>
  );
}

function Latest({ spaceId, isGroup }: { spaceId: string; isGroup: boolean }) {
  const { data, error, mutate } = useApi(expensePageSchema, `/spaces/${spaceId}/expenses?limit=5`);
  return (
    <section className="flex flex-col gap-2">
      <h2 className="font-medium">{bs.home.latest}</h2>
      {!data && (error ? <LoadError error={error} retry={() => void mutate()} /> : <Loading />)}
      {data?.expenses.length === 0 && (
        <>
          <Empty>{bs.home.empty}</Empty>
          <LinkButton href="/dodaj">{bs.expenses.addTitle}</LinkButton>
        </>
      )}
      {data && data.expenses.length > 0 && (
        <>
          <ul className="divide-y">
            {data.expenses.map((expense) => (
              <li key={expense.id}>
                <ExpenseRow expense={expense} showAuthor={isGroup} showDate />
              </li>
            ))}
          </ul>
          <LinkButton href="/troskovi" variant="outline">
            {bs.home.all}
          </LinkButton>
        </>
      )}
    </section>
  );
}
