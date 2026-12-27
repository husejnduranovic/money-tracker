import { cleanName, eurCentsToFeninga, formatKm, type Category } from '@money-tracker/shared';
import { CalendarDays, Check, ChevronDown, ChevronRight, CircleAlert, Download, FileText, Link2, LockKeyhole, Mail, Mic, Pencil, Trash2, UserRound, Users } from 'lucide-react';
import type { ReactNode } from 'react';
import { BigAmount, percentOf } from '@/components/app/amount';
import { CategoryIcon } from '@/components/app/category-icon';
import { ComposerPicture } from '@/components/app/composer-picture';
import { DayBars, MonthBars } from '@/components/app/charts';
import { Phone, Window } from '@/components/app/frames';
import { BudgetRing, CategoryRing } from '@/components/app/rings';
import { Row, SplitBar } from '@/components/app/rows';
import { Tiles } from '@/components/app/tiles';
import { BUDGET, DAYS_IN_MONTH, DAYS_LEFT, decemberExpenses, GOAL, monthTotals, newestFirst, perDay, sum, summaryOf, TODAY, totalsByCategory, totalsByDay, YESTERDAY } from '@/features/demo/data';
import { cn } from '@/lib/utils';
import { bs, dayLabel, dayWithDate, expenseCount, site } from '@/text/bs';

// Pictures for the public pages, made of the app's own pieces and invented data. When a screen of the app
// changes, look at its picture here too. The text next to each one says the same, so screen readers skip them.

const text = site.app;
const categories = totalsByCategory(decemberExpenses);
const days = totalsByDay(decemberExpenses);
const spent = sum(decemberExpenses);
const left = BUDGET - spent;
const daily = perDay(decemberExpenses);

function Decor({ className, children }: { className?: string; children: ReactNode }) {
  return (
    <div aria-hidden inert className={className}>
      {children}
    </div>
  );
}

/** A form field that can't be used. */
function Box({ label, className, children }: { label: string; className?: string; children: ReactNode }) {
  return (
    <div className={className}>
      <p className="pb-1.5 text-[0.75rem] text-muted-foreground">{label}</p>
      <div className="flex h-10 items-center justify-between gap-2 rounded-lg border border-sage/20 bg-ink/50 px-3 text-[0.875rem] whitespace-nowrap">{children}</div>
    </div>
  );
}

function Pill({ className, children }: { className?: string; children: ReactNode }) {
  return <span className={cn('inline-flex h-9 items-center justify-center gap-2 rounded-full bg-secondary px-4 text-[0.8125rem] font-medium whitespace-nowrap', className)}>{children}</span>;
}

const WORDS: { word: string; mark?: 'day' | 'item' | 'price' }[] = [
  { word: 'u petak', mark: 'day' },
  { word: 'pizza', mark: 'item' },
  { word: '14', mark: 'price' },
  { word: 'i' },
  { word: '2 soka', mark: 'item' },
  { word: 'po 3', mark: 'price' },
];
const MARKS = {
  day: { label: bs.expenses.date, line: 'bg-(--category-transport)' },
  item: { label: bs.expenses.item, line: 'bg-pale' },
  price: { label: bs.expenses.amount, line: 'bg-(--category-bills)' },
};

/** A sentence with each word marked by what it becomes, and the expenses under it. */
export function SentencePicture({ className }: { className?: string }) {
  return (
    <Decor className={className}>
      <div className="piece flex flex-wrap items-start gap-x-2.5 gap-y-3 px-5 pt-5 pb-4 text-xl tracking-tight md:text-[1.75rem]">
        {WORDS.map(({ word, mark }) => (
          <span key={word} className={cn(!mark && 'text-muted-foreground')}>
            {word}
            {mark && (
              <>
                <span className={cn('mt-1.5 block h-[3px] rounded-full', MARKS[mark].line)} />
                <span className="block pt-1.5 text-[0.75rem] tracking-normal text-muted-foreground">{MARKS[mark].label}</span>
              </>
            )}
          </span>
        ))}
      </div>
      <div className="mx-9 flex h-7 justify-between">
        <span className="w-px bg-linear-to-b from-sage/40 to-sage/10" />
        <span className="w-px bg-linear-to-b from-sage/40 to-sage/10" />
      </div>
      <div className="grid gap-3 sm:grid-cols-2">
        <Row small category="food" title={site.demo.items.pizza} detail="25.12.2026." amount={1400} className="piece px-4 py-3" />
        <Row small category="drinks" title={site.demo.items.juice} detail={text.times(2, formatKm(300))} amount={600} className="piece px-4 py-3" />
      </div>
    </Decor>
  );
}

/** Danas, Ova sedmica, Ovaj mjesec and Najveća kategorija, as on Početna. */
export function TilesPicture({ className }: { className?: string }) {
  return (
    <Decor className={className}>
      <Tiles totals={{ ...summaryOf(decemberExpenses), largest: categories[0] }} className="grid-cols-2! gap-2.5" />
    </Decor>
  );
}

export function CategoriesPicture({ className, count = 4 }: { className?: string; count?: number }) {
  return (
    <Decor className={cn('piece px-4 pt-5 pb-2', className)}>
      <SplitBar parts={categories} className="mb-2.5" />
      {categories.slice(0, count).map(({ category, amount }) => (
        <Row key={category} small category={category} title={bs.categories[category]} amount={amount} share={percentOf(amount, spent)} />
      ))}
    </Decor>
  );
}

const PEOPLE = {
  amra: { name: text.groups.people.amra, color: 'var(--category-food)' },
  emir: { name: text.groups.people.emir, color: 'var(--category-transport)' },
  lejla: { name: text.groups.people.lejla, color: 'var(--category-bills)' },
  dino: { name: text.groups.people.dino, color: 'var(--category-health)' },
};
type Person = keyof typeof PEOPLE;

function Avatars({ people }: { people: Person[] }) {
  return (
    <span className="flex -space-x-1.5">
      {people.map((person) => (
        <span key={person} className="grid size-8 place-items-center rounded-full text-[0.8125rem] font-semibold text-ink ring-3 ring-card" style={{ background: PEOPLE[person].color }}>
          {PEOPLE[person].name[0]}
        </span>
      ))}
    </span>
  );
}

export function GroupPicture({ name, people, rows, className }: { name: string; people: Person[]; rows: { item: string; category: Category; amount: number; by: Person }[]; className?: string }) {
  return (
    <Decor className={cn('piece px-4 pt-4 pb-2', className)}>
      <div className="flex items-center justify-between gap-3 border-b pb-3">
        <p className="flex items-center gap-2 text-[0.9375rem] font-medium">
          <Users className="size-4 text-mint" /> {name}
        </p>
        <Avatars people={people} />
      </div>
      {rows.map(({ item, category, amount, by }) => (
        <Row key={item} small category={category} title={item} detail={PEOPLE[by].name} amount={amount} />
      ))}
    </Decor>
  );
}

/** The same list on a computer and on a phone. */
export function DevicesPicture({ className }: { className?: string }) {
  const latest = newestFirst(decemberExpenses);
  return (
    <Decor className={cn('relative h-64', className)}>
      <Window title={bs.nav.expenses} className="absolute top-0 left-6 w-[30rem] md:left-8">
        <div className="px-4 pt-2 pb-4">
          {latest.slice(0, 5).map(({ id, item, date, category, amount }) => (
            <Row key={id} small category={category} title={cleanName(item)} detail={dayLabel(date, TODAY)} amount={amount} />
          ))}
        </div>
      </Window>
      <Phone className="absolute top-8 right-5 h-80 w-44 rounded-[1.9rem] p-1.5 [&>div]:rounded-[1.6rem]">
        <p className="px-3 pt-7 pb-1 text-[0.875rem] font-semibold">{bs.nav.expenses}</p>
        <div className="px-3">
          {latest.slice(0, 5).map(({ id, item, category, amount }) => (
            <div key={id} className="flex items-center gap-2 py-1.5 text-[0.75rem]">
              <CategoryIcon category={category} size="sm" className="size-6 [&>svg]:size-3" />
              <span className="flex-1 truncate">{cleanName(item)}</span>
              <span className="tabular-nums">{formatKm(amount).replace(' KM', '')}</span>
            </div>
          ))}
        </div>
      </Phone>
    </Decor>
  );
}

/** The private space in front, with a lock, and the group behind it. */
export function PrivacyPicture({ className }: { className?: string }) {
  return (
    <Decor className={cn('relative', className)}>
      <div className="piece mx-5 flex items-center gap-3 px-4 pt-3.5 pb-9 text-[0.875rem] opacity-70">
        <span className="grid size-8 place-items-center rounded-full bg-secondary">
          <Users className="size-4" />
        </span>
        <span className="flex-1">
          {text.groups.family}
          <span className="block text-[0.75rem] text-muted-foreground">{bs.spaces.groupHint}</span>
        </span>
        <Avatars people={['amra', 'emir', 'lejla']} />
      </div>
      <div className="piece relative -mt-6 border-mint/35 p-4">
        <div className="flex items-center gap-3 border-b pb-3.5 text-[0.9375rem] font-medium">
          <span className="grid size-10 place-items-center rounded-full bg-mint text-ink">
            <LockKeyhole className="size-5" strokeWidth={2.4} />
          </span>
          <span className="flex-1">
            {bs.spaces.private}
            <span className="block text-[0.8125rem] font-normal text-muted-foreground">{bs.spaces.privateHint}</span>
          </span>
          <span className="grid size-5 place-items-center rounded-full bg-mint/20 text-mint">
            <Check className="size-3.5" strokeWidth={3} />
          </span>
        </div>
        {newestFirst(decemberExpenses)
          .slice(0, 4)
          .map(({ id, item, date, category, amount }) => (
            <Row key={id} small category={category} title={cleanName(item)} detail={dayLabel(date, TODAY)} amount={amount} />
          ))}
      </div>
    </Decor>
  );
}

export function PrivateRowsPicture({ className }: { className?: string }) {
  return (
    <Decor className={cn('piece px-4 pt-4 pb-2', className)}>
      <div className="flex items-center justify-between gap-3 border-b pb-3">
        <p className="flex h-8 items-center gap-2 text-[0.9375rem] font-medium">
          <LockKeyhole className="size-4 text-mint" /> {bs.spaces.private}
        </p>
        <span className="text-[0.8125rem] text-muted-foreground">{bs.spaces.privateHint}</span>
      </div>
      {newestFirst(decemberExpenses)
        .slice(0, 3)
        .map(({ id, item, date, category, amount }) => (
          <Row key={id} small category={category} title={cleanName(item)} detail={dayLabel(date, TODAY)} amount={amount} />
        ))}
    </Decor>
  );
}

/** The list in a computer window: filters, one row being edited, and the CSV file on top. */
export function ListPicture({ className, csv = true }: { className?: string; csv?: boolean }) {
  const rows = newestFirst(decemberExpenses).slice(1, 5);
  return (
    <Decor className={cn('relative', className)}>
      <Window title={bs.nav.expenses} className="w-full min-w-[34rem]">
        <div className="flex items-center gap-2 border-b px-5 py-4">
          <p className="mr-auto text-[1.0625rem] font-semibold">{bs.months[11]} 2026.</p>
          <Pill>
            {bs.expenses.allCategories} <ChevronDown className="size-4" />
          </Pill>
        </div>
        <div className={cn('px-5 pt-1', csv ? 'pb-28' : 'pb-6')}>
          {rows.map(({ id, item, date, category, amount }, index) =>
            index === 1 ? (
              <div key={id} className="-mx-2 my-1 grid grid-cols-[1.2fr_1fr_auto] items-end gap-3 rounded-xl border border-mint/40 bg-mint/5 p-3">
                <Box label={bs.expenses.item}>{cleanName(item)}</Box>
                <Box label={bs.expenses.amount}>
                  <span className="flex items-center">
                    {formatKm(4500).replace(' KM', '')}
                    <span className="ml-0.5 h-4 w-px bg-mint" />
                  </span>
                  <span className="text-muted-foreground">KM</span>
                </Box>
                <Pill className="h-10 bg-primary text-primary-foreground">{bs.common.save}</Pill>
              </div>
            ) : (
              <Row key={id} small category={category} title={cleanName(item)} detail={`${dayLabel(date, TODAY)} · ${bs.categories[category]}`} amount={amount}>
                <span className="ml-2 flex gap-3 text-muted-foreground">
                  <Pencil className="size-4" />
                  <Trash2 className="size-4" />
                </span>
              </Row>
            ),
          )}
        </div>
      </Window>
      {csv && <FileChip className="absolute bottom-10 left-11 md:right-10 md:left-auto" />}
    </Decor>
  );
}

function FileChip({ className }: { className?: string }) {
  return (
    <div className={cn('piece flex items-center gap-3 border-mint/40 bg-chosen py-3 pr-5 pl-3 text-[0.875rem]', className)}>
      <span className="grid size-11 place-items-center rounded-xl bg-mint/15 text-mint">
        <Download className="size-5" />
      </span>
      <span>
        <span className="block font-medium">{text.file}</span>
        <span className="block text-[0.75rem] text-muted-foreground">{expenseCount(decemberExpenses.length)}</span>
      </span>
    </div>
  );
}

export function MonthsPicture({ className }: { className?: string }) {
  return (
    <Decor className={cn('piece p-5 md:p-7', className)}>
      <div className="flex items-start justify-between gap-3 pb-6">
        <div>
          <p className="text-[0.875rem] text-muted-foreground">{text.spent}</p>
          <BigAmount amount={spent} className="text-[2.125rem] md:text-[min(2.5rem,11vw)]" />
        </div>
        <Pill>
          {bs.months[11]} <ChevronDown className="size-4" />
        </Pill>
      </div>
      <MonthBars months={monthTotals} className="md:h-56" />
    </Decor>
  );
}

export function CategoryRingPicture({ className }: { className?: string }) {
  return (
    <Decor className={cn('flex flex-wrap items-center justify-center gap-x-8 gap-y-5', className)}>
      <CategoryRing parts={categories} label={text.spentByCategory} size={190} stroke={14}>
        <p className="text-[0.8125rem] text-muted-foreground">{text.spent}</p>
        <BigAmount amount={spent} className="text-[1.875rem]" />
      </CategoryRing>
      <ul className="flex flex-col gap-2.5 text-[0.875rem]">
        {categories.slice(0, 5).map(({ category, amount }) => (
          <li key={category} className="flex items-center gap-2.5">
            <span className="size-2.5 rounded-full" style={{ background: `var(--category-${category})` }} />
            <span className="w-20">{bs.categories[category]}</span>
            <span className="text-muted-foreground tabular-nums">{percentOf(amount, spent)}</span>
          </li>
        ))}
      </ul>
    </Decor>
  );
}

export function BudgetPicture({ className, goal = true }: { className?: string; goal?: boolean }) {
  return (
    <Decor className={cn('flex flex-col items-center', className)}>
      <BudgetRing left={left / BUDGET} label={text.budget} size={210}>
        <p className="text-[0.875rem]">{text.left}</p>
        <BigAmount amount={left} className="text-[min(2.25rem,11vw)]" />
        <p className="text-[0.8125rem] text-muted-foreground">{text.daysLeft(DAYS_LEFT)}</p>
      </BudgetRing>
      {goal && (
        <p className="piece -mt-5 px-4 py-2.5 text-center text-[0.8125rem] text-foreground/85">
          {text.goal(formatKm(GOAL).replace(',00', ''))}
          <span className="font-semibold whitespace-nowrap text-foreground">{formatKm(daily)}</span>
          {text.perDay}
        </p>
      )}
    </Decor>
  );
}

/** The field on "Dodaj trošak" with a sentence in it. */
export function TypedPicture({ className }: { className?: string }) {
  return (
    <Decor className={className}>
      <ComposerPicture filled>
        <span className="text-foreground">{site.demo.sentences.friday}</span>
        <span className="ml-0.5 inline-block h-6 w-0.5 translate-y-1 bg-mint" />
      </ComposerPicture>
    </Decor>
  );
}

export interface PictureRow {
  item: string;
  category: Category;
  detail: string;
  amount: number | null;
}

const MISSING: PictureRow[] = [
  { item: site.demo.items.coffee, category: 'drinks', detail: dayWithDate(TODAY, TODAY), amount: 200 },
  { item: site.demo.items.cinema, category: 'entertainment', detail: dayWithDate(TODAY, TODAY), amount: null },
];

/**
 * The card with what came out of a sentence, as the app shows it before saving.
 * "narrow" is for the picture of a phone, where a row has room only for the date.
 */
export function ResultPicture({ rows = MISSING, waits, narrow = false, className }: { rows?: PictureRow[]; waits?: { card: string; press: string }; narrow?: boolean; className?: string }) {
  const wait = (time?: string) => (time ? { ['--wait' as string]: time } : undefined);
  return (
    <div className={cn('pastel flex flex-col bg-pastel-mint p-3', waits && 'appear', className)} style={wait(waits?.card)}>
      <div className="px-2 pt-1.5 pb-3">
        <p className="text-[0.9375rem] font-medium">{bs.add.preview}</p>
        <BigAmount amount={sum(rows.map(({ amount }) => ({ amount: amount ?? 0 })))} className="pt-1.5 text-[2.625rem] leading-none" />
        <p className="pt-1.5 text-[0.8125rem] text-muted-foreground">
          {expenseCount(rows.length)}
          {rows.some(({ amount }) => amount === null) && <span className="font-medium text-foreground">. {bs.add.totalIncomplete}</span>}
        </p>
      </div>
      <div className="flex flex-col gap-1.5">
        {rows.map(({ item, category, detail, amount }) => (
          <div key={item} className={cn('rounded-[1.125rem]', amount === null ? 'bg-note ring-1 ring-note-line/60' : 'bg-background')}>
            <div className="flex items-center gap-2.5 px-2.5 py-2.5">
              <CategoryIcon category={category} tone="ink" size="sm" className="size-9" />
              <span className="min-w-0 flex-1">
                <span className="block text-[0.9375rem] leading-5 font-medium">
                  {item} {!narrow && <span className="text-[0.75rem] font-normal text-muted-foreground">{bs.categories[category]}</span>}
                </span>
                <span className="block text-[0.75rem] leading-4 text-muted-foreground">{detail}</span>
              </span>
              {amount !== null && <span className="text-[0.9375rem] font-semibold whitespace-nowrap tabular-nums">{formatKm(amount)}</span>}
              {!narrow && <ChevronRight className="-mr-1 size-4 text-muted-foreground" />}
            </div>
            {amount === null && (
              <div className="flex items-center gap-2 px-3 pb-3 text-[0.8125rem] font-medium text-note-text">
                <CircleAlert className="size-4 shrink-0" />
                <span className="flex-1">{bs.add.problems.amount}</span>
                <span className="flex h-9 w-24 items-center justify-between rounded-lg border border-input bg-field px-2.5 text-muted-foreground">
                  <span className="h-4 w-px bg-foreground" /> KM
                </span>
              </div>
            )}
          </div>
        ))}
      </div>
      <p className={cn('mt-3 grid h-12 place-items-center rounded-full bg-primary text-[0.9375rem] font-medium text-primary-foreground', waits && 'press-once')} style={wait(waits?.press)}>
        {bs.common.save}
      </p>
    </div>
  );
}

/** The same card on the public pages. Without "rows": "kafa 2, kino", where one amount is missing. */
export function PreviewPicture({ className, rows }: { className?: string; rows?: PictureRow[] }) {
  return (
    <Decor className={className}>
      <ResultPicture rows={rows} />
    </Decor>
  );
}

/** What comes out of "u petak pizza 14 i 2 soka po 3". */
export const FRIDAY_ROWS: PictureRow[] = [
  { item: site.demo.items.pizza, category: 'food', detail: '25.12.2026.', amount: 1400 },
  { item: site.demo.items.juice, category: 'drinks', detail: `25.12.2026. · ${bs.add.calculation('2', formatKm(300))}`, amount: 600 },
];

/** What comes out of "jučer burek 5 i kafa 2". */
export const YESTERDAY_ROWS: PictureRow[] = [
  { item: site.demo.items.burek, category: 'food', detail: dayWithDate(YESTERDAY, TODAY), amount: 500 },
  { item: site.demo.items.coffee, category: 'drinks', detail: dayWithDate(YESTERDAY, TODAY), amount: 200 },
];

export function ManualPicture({ className }: { className?: string }) {
  return (
    <Decor className={cn('piece grid grid-cols-2 gap-3.5 p-5', className)}>
      <Box label={bs.expenses.item} className="col-span-2">
        {site.demo.items.lunch}
      </Box>
      <Box label={bs.expenses.amount}>12,00</Box>
      <Box label={bs.expenses.currency}>
        {bs.expenses.currencies.EUR} <ChevronDown className="size-4 text-muted-foreground" />
      </Box>
      <p className="col-span-2 -mt-1 text-[0.8125rem] text-mint tabular-nums">{bs.expenses.equals(formatKm(eurCentsToFeninga(1200)))}</p>
      <Box label={bs.expenses.category}>
        {bs.categories.food} <ChevronDown className="size-4 text-muted-foreground" />
      </Box>
      <Box label={bs.expenses.date}>
        27.12.2026. <CalendarDays className="size-4 text-muted-foreground" />
      </Box>
    </Decor>
  );
}

export function InvitePicture({ className }: { className?: string }) {
  return (
    <Decor className={cn('piece p-5', className)}>
      <div className="flex items-center justify-between gap-3">
        <p className="flex items-center gap-2 text-[0.9375rem] font-medium">
          <Link2 className="size-4 text-mint" /> {text.invite}
        </p>
        <span className="text-[0.8125rem] text-muted-foreground">{text.inviteUntil}</span>
      </div>
      <div className="mt-3 flex items-center gap-2 rounded-xl border bg-ink/50 py-1.5 pr-1.5 pl-3.5 text-[0.875rem]">
        <span className="flex-1 truncate text-muted-foreground">{text.link}</span>
        <Pill className="bg-primary text-primary-foreground">{bs.common.copy}</Pill>
      </div>
    </Decor>
  );
}

export function CsvPicture({ className }: { className?: string }) {
  return (
    <Decor className={cn('relative', className)}>
      <div className="piece overflow-clip text-[0.8125rem]">
        <div className="grid grid-cols-[1.25fr_1.3fr_1fr_.8fr] gap-2 bg-secondary px-4 py-2.5 font-medium">
          {[bs.expenses.date, bs.expenses.item, bs.expenses.category, 'KM'].map((name) => (
            <span key={name}>{name}</span>
          ))}
        </div>
        {decemberExpenses.slice(0, 5).map(({ id, date, item, category, amount }) => (
          <div key={id} className="grid grid-cols-[1.25fr_1.3fr_1fr_.8fr] gap-2 border-t px-4 py-2.5 text-muted-foreground tabular-nums">
            <span>{dayLabel(date, TODAY)}</span>
            <span className="truncate text-foreground">{item}</span>
            <span className="truncate">{bs.categories[category]}</span>
            <span>{formatKm(amount).replace(' KM', '')}</span>
          </div>
        ))}
      </div>
      <FileChip className="absolute -right-2 -bottom-6" />
    </Decor>
  );
}

export function AccountPicture({ className }: { className?: string }) {
  return (
    <Decor className={cn('piece p-5', className)}>
      <div className="flex items-center gap-3 border-b pb-4">
        <span className="grid size-11 place-items-center rounded-full bg-secondary">
          <UserRound className="size-5" />
        </span>
        <span className="flex-1 text-[0.9375rem] font-medium">{bs.profile.title}</span>
      </div>
      <p className="flex items-center gap-3 pt-4 text-[0.875rem]">
        <span className="grid size-5 place-items-center rounded-md bg-mint text-ink">
          <Check className="size-3.5" strokeWidth={3} />
        </span>
        {bs.profile.deleteExpenses}
      </p>
      <Pill className="mt-4 h-11 w-full bg-destructive/15 text-[0.9375rem] text-destructive">{bs.profile.deleteButton}</Pill>
    </Decor>
  );
}

// ---- What doesn't work yet ----

export function GoalPicture({ className }: { className?: string }) {
  return (
    <Decor className={cn('piece p-5', className)}>
      <BigAmount amount={GOAL} className="text-[2.125rem]" />
      <div className="mt-4 h-2.5 rounded-full bg-(--track)">
        <div className="h-full w-3/5 rounded-full bg-mint" />
      </div>
      <p className="flex items-center gap-3 pt-4 text-[0.8125rem] text-muted-foreground">
        <CategoryIcon category="drinks" size="sm" /> {text.suggestion}
      </p>
    </Decor>
  );
}

export function ReceiptPicture({ className }: { className?: string }) {
  return (
    <Decor className={cn('flex flex-col items-center', className)}>
      <div className="w-40 -rotate-2 rounded-t-sm bg-paper px-4 pt-4 pb-12 text-[0.75rem] text-ink">
        <p className="pb-2 text-center font-semibold">{text.receipt}</p>
        {[38, 60, 46, 54].map((width, index) => (
          <p key={width} className="flex items-center justify-between py-1">
            <span className="h-1.5 rounded-full bg-ink/25" style={{ width }} />
            <span className="tabular-nums">{['1,60', '4,20', '2,75', '9,90'][index]}</span>
          </p>
        ))}
      </div>
      <Row small category="food" title={text.items.groceries} detail={text.today} amount={1845} className="piece relative -mt-10 w-full px-4 py-3" />
    </Decor>
  );
}

export function EmailPicture({ className }: { className?: string }) {
  return (
    <Decor className={cn('piece p-4', className)}>
      <p className="flex items-center justify-between pb-3 text-[0.8125rem] text-muted-foreground">
        <span className="flex items-center gap-2">
          <Mail className="size-4" /> {text.waiting}
        </span>
        <span className="grid size-6 place-items-center rounded-full bg-mint text-[0.75rem] font-semibold text-ink">1</span>
      </p>
      <div className="flex items-center gap-3 rounded-xl border p-3 text-[0.875rem]">
        <span className="grid size-9 place-items-center rounded-lg bg-secondary">
          <FileText className="size-4" />
        </span>
        <span className="flex-1 truncate">{text.invoice}</span>
        <span className="tabular-nums">{formatKm(4820)}</span>
      </div>
    </Decor>
  );
}

export function VoicePicture({ className }: { className?: string }) {
  return (
    <Decor className={cn('flex flex-col items-center gap-4', className)}>
      <div className="flex h-14 items-center gap-1">
        {[14, 26, 40, 22, 50, 34, 56, 30, 44, 20, 36, 16, 28, 12].map((height, index) => (
          <span key={index} className="w-1.5 rounded-full bg-mint" style={{ height, opacity: 0.45 + height / 100 }} />
        ))}
      </div>
      <p className="piece flex items-center gap-2.5 rounded-full py-2 pr-5 pl-2 text-[0.875rem]">
        <span className="grid size-8 place-items-center rounded-full bg-mint text-ink">
          <Mic className="size-4" />
        </span>
        {text.listening}
      </p>
    </Decor>
  );
}

export function DaysPicture({ className }: { className?: string }) {
  return (
    <Decor className={cn('piece p-5', className)}>
      <DayBars month="2026-12" days={days} daysInMonth={DAYS_IN_MONTH} label={text.byDay} className="h-32 flex-none" />
    </Decor>
  );
}
