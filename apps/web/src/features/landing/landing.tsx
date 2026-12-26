'use client';

import { formatKm } from '@money-tracker/shared';
import { useSearchParams } from 'next/navigation';
import { LoginButton } from '@/features/session/login-button';
import { bs } from '@/text/bs';

const EXAMPLE = [
  { item: bs.landing.exampleItems.coffee, category: bs.categories.drinks, amount: 300 },
  { item: bs.landing.exampleItems.fuel, category: bs.categories.transport, amount: 6000 },
];

export function Landing() {
  const problem = bs.session.problems[useSearchParams().get('prijava') ?? ''];
  return (
    <main className="mx-auto flex max-w-md flex-col gap-6 px-4 py-10">
      <header className="flex flex-col gap-2">
        <h1 className="text-2xl font-semibold">{bs.appName}</h1>
        <p className="text-lg">{bs.landing.pitch}</p>
      </header>
      <section aria-label={bs.landing.exampleTitle} className="flex flex-col gap-3 rounded-lg border p-4">
        <p className="font-medium">{bs.landing.exampleInput}</p>
        <p className="text-sm text-muted-foreground">{bs.landing.exampleResult}</p>
        <ul className="flex flex-col gap-2">
          {EXAMPLE.map(({ item, category, amount }) => (
            <li key={item} className="flex justify-between gap-4">
              <span>
                {item} <span className="text-sm text-muted-foreground">{category}</span>
              </span>
              <span className="font-medium whitespace-nowrap">{formatKm(amount)}</span>
            </li>
          ))}
        </ul>
        <p className="text-sm text-muted-foreground">{bs.landing.exampleNote}</p>
      </section>
      {problem && (
        <p role="alert" className="text-destructive">
          {problem}
        </p>
      )}
      <LoginButton />
    </main>
  );
}
