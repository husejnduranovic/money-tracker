'use client';

import { formatKm, type Category } from '@money-tracker/shared';
import { ArrowUp, Car, ChevronDown, Cigarette, Clapperboard, Coffee, Ellipsis, HeartPulse, House, List, Plus, ReceiptText, ShoppingBag, User, Users, Utensils, type LucideIcon } from 'lucide-react';
import { useRef, useState, type ReactNode } from 'react';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { bs } from '@/text/bs';
import { BUDGET, byCategory, dayName, daysLeft, GOAL, latest, left, perDayForGoal, spent } from './data';
import { BudgetRing, categoryColor, CategoryRing } from './rings';

const ICONS: Record<Category, LucideIcon> = {
  food: Utensils,
  drinks: Coffee,
  tobacco: Cigarette,
  transport: Car,
  bills: ReceiptText,
  shopping: ShoppingBag,
  health: HeartPulse,
  entertainment: Clapperboard,
  other: Ellipsis,
};

const percent = (amount: number, of: number) => `${Math.round((100 * amount) / of)} %`;
const countText = (count: number) => {
  const few = count % 10 >= 2 && count % 10 <= 4 && !(count % 100 >= 12 && count % 100 <= 14);
  return `${count} ${count % 10 === 1 && count % 100 !== 11 ? 'trošak' : few ? 'troška' : 'troškova'}`;
};

/** "225" large and ",70 KM" small. */
function BigAmount({ amount }: { amount: number }) {
  const [whole, rest] = formatKm(amount).split(',');
  return (
    <p className="mt-px -mb-0.5 text-[44px] leading-[46px] font-semibold tracking-[-0.03em]">
      {whole}
      <span className="ml-0.5 text-[22px] tracking-[-0.01em]">,{rest}</span>
    </p>
  );
}

function Row({ category, title, detail, amount, share }: { category: Category; title: string; detail: string; amount: number; share?: string }) {
  const Icon = ICONS[category];
  return (
    <li className="flex items-center gap-4 py-[18px] text-[17px] leading-[22px]">
      <span className="grid size-[42px] shrink-0 place-items-center rounded-full text-white" style={{ background: categoryColor(category) }}>
        <Icon className="size-[23px]" strokeWidth={2.6} aria-hidden />
      </span>
      <span className="min-w-0 flex-1">
        <span className="block truncate">{title}</span>
        <span className="block text-[15px] leading-5 text-muted-foreground">{detail}</span>
      </span>
      <span className="self-start text-right tabular-nums">
        <span className="block">{formatKm(amount)}</span>
        {share && <span className="block text-[15px] leading-5 text-muted-foreground">{share}</span>}
      </span>
    </li>
  );
}

function RoundedList({ children }: { children: ReactNode }) {
  return <Card className="gap-0 rounded-2xl px-4 py-1 text-base ring-0">{children}</Card>;
}

const NAV: { label: string; icon: LucideIcon }[] = [
  { label: bs.nav.home, icon: House },
  { label: bs.nav.expenses, icon: List },
  { label: bs.nav.groups, icon: Users },
  { label: bs.nav.profile, icon: User },
];

function NavItem({ index }: { index: number }) {
  const { label, icon: Icon } = NAV[index]!;
  const current = index === 0;
  return (
    <button type="button" aria-current={current ? 'page' : undefined} className="flex h-14 flex-col items-center justify-center gap-1 rounded-xl text-xs font-medium text-muted-foreground outline-none focus-visible:ring-3 focus-visible:ring-ring aria-[current]:text-foreground">
      <Icon className="size-6" strokeWidth={current ? 2.25 : 2} aria-hidden />
      {label}
    </button>
  );
}

export function DesignHome() {
  const [text, setText] = useState('');
  const [note, setNote] = useState(false);
  const field = useRef<HTMLInputElement>(null);
  return (
    <div className="design relative min-h-dvh bg-background text-foreground antialiased">
      <div className="absolute inset-x-0 top-0 h-[440px]" style={{ background: 'var(--glow)' }} aria-hidden />
      <main className="relative mx-auto max-w-[430px] px-4 pb-32">
        <h1 className="sr-only">{bs.nav.home}</h1>
        <header className="flex h-16 items-center justify-between">
          <Button variant="secondary" className="rounded-full pr-3 pl-4 text-[17px]" aria-label="Prostor: Privatno. Promijeni prostor">
            Privatno <ChevronDown className="size-5" aria-hidden />
          </Button>
          <Button variant="secondary" size="icon" className="rounded-full text-[17px] font-semibold" aria-label={bs.nav.profile}>
            A
          </Button>
        </header>

        <section className="pt-12" aria-label="Budžet">
          <BudgetRing part={spent / BUDGET} label={`Potrošeno je ${percent(spent, BUDGET)} budžeta od ${formatKm(BUDGET)}.`}>
            <p className="text-[17px] leading-6">Ostalo</p>
            <BigAmount amount={left} />
            <p className="text-[15px] leading-6 text-white/75">još {daysLeft} dana</p>
          </BudgetRing>
        </section>

        <form
          className="relative"
          onSubmit={(event) => {
            event.preventDefault();
            setNote(true);
          }}
        >
          <Input
            ref={field}
            value={text}
            onChange={(event) => {
              setText(event.target.value);
              setNote(false);
            }}
            aria-label={bs.nav.add}
            placeholder="npr. kafa 3 KM, gorivo 60"
            autoComplete="off"
            className="h-[52px]! rounded-full bg-card pr-14 pl-5 text-[17px] md:text-[17px]"
          />
          {text.trim() !== '' && (
            <Button type="submit" size="icon" aria-label={bs.nav.add} className="absolute top-1 right-1 rounded-full">
              <ArrowUp className="size-5" aria-hidden />
            </Button>
          )}
          <p role="status" className="text-center text-[15px] text-muted-foreground not-empty:pt-3">
            {note && 'Ovo je samo izgled. Trošak se ne čuva.'}
          </p>
        </form>

        <p className="py-6 text-center text-[14px] leading-5 min-[380px]:text-[15px] whitespace-nowrap text-white/75">
          Cilj {formatKm(GOAL).replace(',00', '')}: možeš potrošiti još <span className="font-semibold text-white">{formatKm(perDayForGoal)}</span> na dan
        </p>

        <section aria-label={bs.home.latest}>
          <RoundedList>
            <ul>
              {latest.map(({ item, day, category, amount }, index) => (
                <Row key={index} category={category} title={item} detail={dayName(day)} amount={amount} />
              ))}
            </ul>
            <Button variant="ghost" className="h-[52px]! w-full text-[17px]">
              Vidi sve
            </Button>
          </RoundedList>
        </section>

        <section className="pt-12" aria-labelledby="kategorije">
          <CategoryRing parts={byCategory} label="Potrošeno po kategorijama">
            <p className="text-[17px] leading-6">Potrošeno</p>
            <BigAmount amount={spent} />
            <p className="text-[15px] leading-6 text-muted-foreground">decembar</p>
          </CategoryRing>
          <h2 id="kategorije" className="pt-8 pb-4 text-[19px] leading-6 font-medium">
            {bs.expenses.byCategory}
          </h2>
          <RoundedList>
            <ul>
              {byCategory.slice(0, 4).map(({ category, amount, count }) => (
                <Row key={category} category={category} title={bs.categories[category]} detail={countText(count)} amount={amount} share={percent(amount, spent)} />
              ))}
            </ul>
          </RoundedList>
        </section>
      </main>

      <nav aria-label={bs.nav.label} className="fixed inset-x-0 bottom-0 bg-black pb-[env(safe-area-inset-bottom)]">
        <div className="mx-auto grid h-[68px] max-w-[430px] grid-cols-5 items-center px-2">
          <NavItem index={0} />
          <NavItem index={1} />
          <Button size="icon" className="mx-auto size-14! rounded-full" aria-label={bs.nav.add} onClick={() => field.current?.focus()}>
            <Plus className="size-7" strokeWidth={2.25} aria-hidden />
          </Button>
          <NavItem index={2} />
          <NavItem index={3} />
        </div>
      </nav>
    </div>
  );
}
