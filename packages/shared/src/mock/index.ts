import { addDays, weekday } from '../dates.js';
import type { Category, Currency } from '../expenses.js';

// Six months of invented spending, July to December 2026, for the public demo and for "npm run dev:mock".
// Both use exactly these rows, so they show the same numbers. Nothing here belongs to a real person.
// The names look the way people type them, because the app must show them neatly anyway.

export interface MockExpense {
  space: 'private' | 'group';
  /** In the group two people add expenses: the one who is looking, and their partner. */
  by: 'me' | 'partner';
  date: string;
  item: string;
  category: Category;
  /** Feninga or euro cents, as entered. */
  amount: number;
  currency: Currency;
}

export const MOCK_FIRST_DAY = '2026-07-01';
export const MOCK_LAST_DAY = '2026-12-31';
export const MOCK_GROUP = { name: 'Nas dvoje', partner: 'Lejla' };
/** Per month, in feninga. */
export const MOCK_BUDGETS = { private: 300_000, group: 85_000 };
/** What each of the two wants to spend less in a month. */
export const MOCK_GOALS = { private: 15_000, group: 5000 };

const MONTHS = ['2026-07', '2026-08', '2026-09', '2026-10', '2026-11', '2026-12'];
/** On holiday nobody buys their usual coffee at home. */
const HOLIDAY = { from: '2026-08-08', to: '2026-08-17' };

/** What comes every month on the same day. One amount per month, 0 when there is none. */
const monthly: [day: number, item: string, category: Category, amounts: number[], currency?: Currency][] = [
  [1, 'kirija', 'bills', [70000, 70000, 70000, 70000, 70000, 70000]],
  [2, 'teretana', 'entertainment', [4500, 4500, 4500, 4500, 4500, 4500]],
  [3, 'internet', 'bills', [4490, 4490, 4490, 4490, 5290, 5290]],
  [5, 'telefon', 'bills', [3000, 3000, 3000, 3000, 3000, 3000]],
  [8, 'struja', 'bills', [4870, 5230, 4610, 5120, 6480, 7150]],
  [10, 'voda', 'bills', [1890, 2140, 1970, 1860, 1790, 1840]],
  [12, 'netflix', 'entertainment', [999, 999, 999, 999, 999, 999], 'EUR'],
  [15, 'grijanje', 'bills', [0, 0, 0, 5600, 8800, 9400]],
  [18, 'frizer', 'other', [2000, 2000, 2000, 2000, 2000, 2500]],
  [20, 'spotify', 'entertainment', [599, 599, 599, 599, 599, 599], 'EUR'],
];

type Single = [date: string, item: string, category: Category, amount: number, currency?: Currency];

const singles: Single[] = [
  ['2026-07-04', 'sandale', 'shopping', 7900],
  ['2026-07-09', 'krema za sunčanje', 'health', 1890],
  ['2026-07-11', 'ulaznice za bazen', 'entertainment', 2400],
  ['2026-07-17', 'poklon za rođendan', 'other', 5000],
  ['2026-07-21', 'registracija auta', 'transport', 21840],
  ['2026-07-25', 'koncert na otvorenom', 'entertainment', 3500],
  ['2026-07-29', 'ventilator', 'shopping', 6990],

  ['2026-08-03', 'kupaći i peškir', 'shopping', 6480],
  ['2026-08-07', 'putno osiguranje', 'other', 1800],
  ['2026-08-08', 'apartman u Makarskoj 9 noći', 'entertainment', 54000, 'EUR'],
  ['2026-08-08', 'gorivo do mora', 'transport', 11200],
  ['2026-08-08', 'autoput', 'transport', 1240, 'EUR'],
  ['2026-08-09', 'namirnice na moru', 'food', 4680, 'EUR'],
  ['2026-08-09', 'sladoled', 'food', 640, 'EUR'],
  ['2026-08-10', 'ručak na plaži', 'food', 3850, 'EUR'],
  ['2026-08-10', 'kafa', 'drinks', 440, 'EUR'],
  ['2026-08-11', 'izlet brodom', 'entertainment', 7000, 'EUR'],
  ['2026-08-12', 'večera riba', 'food', 5260, 'EUR'],
  ['2026-08-12', 'kafa', 'drinks', 440, 'EUR'],
  ['2026-08-13', 'namirnice na moru', 'food', 3920, 'EUR'],
  ['2026-08-14', 'ležaljke i suncobran', 'entertainment', 2500, 'EUR'],
  ['2026-08-15', 'pizza', 'food', 2350, 'EUR'],
  ['2026-08-16', 'suveniri', 'shopping', 1900, 'EUR'],
  ['2026-08-17', 'gorivo za povratak', 'transport', 5800, 'EUR'],
  ['2026-08-24', 'apoteka', 'health', 2260],
  ['2026-08-29', 'knjiga', 'shopping', 2450],

  ['2026-09-02', 'školski pribor za sestričnu', 'other', 4380],
  ['2026-09-05', 'patike', 'shopping', 13900],
  ['2026-09-12', 'zubar', 'health', 9000],
  ['2026-09-16', 'zamjena ulja', 'transport', 11500],
  ['2026-09-19', 'kino i kokice', 'entertainment', 2150],
  ['2026-09-23', 'apoteka', 'health', 1470],
  ['2026-09-26', 'rođendanska večera', 'food', 6840],

  ['2026-10-03', 'zimske gume', 'transport', 28600],
  ['2026-10-07', 'apoteka', 'health', 2310],
  ['2026-10-10', 'duks', 'shopping', 5990],
  ['2026-10-17', 'pozorište', 'entertainment', 3000],
  ['2026-10-22', 'lampa za sto', 'shopping', 3790],
  ['2026-10-31', 'poklon za bebu', 'other', 6000],

  ['2026-11-04', 'apoteka', 'health', 1820],
  ['2026-11-07', 'jakna', 'shopping', 18900],
  ['2026-11-14', 'stomatolog kontrola', 'health', 5000],
  ['2026-11-21', 'kino i kokice', 'entertainment', 2150],
  ['2026-11-27', 'slušalice na popustu', 'shopping', 8900],
  ['2026-11-28', 'večera s društvom', 'food', 5480],

  ['2026-12-04', 'apoteka', 'health', 2140],
  ['2026-12-05', 'čizme', 'shopping', 14900],
  ['2026-12-12', 'pokloni za praznike', 'other', 12400],
  ['2026-12-19', 'igrica u eurima', 'entertainment', 1999, 'EUR'],
  ['2026-12-20', 'ukrasi za jelku', 'shopping', 3260],
  ['2026-12-23', 'namirnice za praznike', 'food', 12780],
  ['2026-12-26', 'božićna večera', 'food', 5920],
  ['2026-12-30', 'pokloni za djecu', 'other', 6500],
  ['2026-12-31', 'kolači za doček', 'food', 4250],
];

const group: [by: MockExpense['by'], ...row: Single][] = [
  ['partner', '2026-07-05', 'kino', 'entertainment', 1600],
  ['me', '2026-07-12', 'večera', 'food', 5340],
  ['me', '2026-07-19', 'gorivo za izlet', 'transport', 6000],
  ['partner', '2026-07-19', 'ručak na Vlašiću', 'food', 4650],
  ['partner', '2026-07-28', 'posteljina', 'shopping', 8900],
  ['me', '2026-08-02', 'namirnice', 'food', 6120],
  ['partner', '2026-08-06', 'poklon za svadbu', 'other', 20000],
  ['me', '2026-08-22', 'svadba, taksi', 'transport', 2200],
  ['partner', '2026-08-30', 'pizza', 'food', 2800],
  ['me', '2026-09-06', 'večera', 'food', 4980],
  ['partner', '2026-09-13', 'karte za utakmicu', 'entertainment', 4000],
  ['me', '2026-09-20', 'namirnice', 'food', 7430],
  ['partner', '2026-09-27', 'kafa i kolači', 'drinks', 1450],
  ['partner', '2026-10-04', 'usisivač', 'shopping', 24900],
  ['me', '2026-10-11', 'ručak', 'food', 3860],
  ['partner', '2026-10-18', 'namirnice', 'food', 6890],
  ['me', '2026-10-25', 'kino', 'entertainment', 1600],
  ['me', '2026-11-01', 'večera', 'food', 5120],
  ['partner', '2026-11-08', 'pokrivač', 'shopping', 7900],
  ['me', '2026-11-15', 'namirnice', 'food', 8240],
  ['partner', '2026-11-22', 'hotel za vikend', 'entertainment', 6500, 'EUR'],
  ['me', '2026-11-22', 'gorivo za izlet', 'transport', 6500],
  ['partner', '2026-12-06', 'kafa i kolači', 'drinks', 1680],
  ['me', '2026-12-06', 'namirnice', 'food', 7350],
  ['partner', '2026-12-13', 'jelka', 'shopping', 5500],
  ['me', '2026-12-19', 'večera', 'food', 6240],
  ['partner', '2026-12-20', 'klizanje', 'entertainment', 2400],
  ['me', '2026-12-26', 'ručak', 'food', 4180],
  ['partner', '2026-12-31', 'namirnice za doček', 'food', 9600],
];

/** Always the same "random" whole numbers, so everyone sees the same six months. */
function dice(seed: number) {
  let state = seed;
  const roll = (sides: number) => {
    state = (state * 48271) % 2147483647;
    return state % sides;
  };
  return { roll, pick: <Value>(list: readonly Value[]): Value => list[roll(list.length)]! };
}

/** Coffee, bread, lunches, groceries: what comes by itself, more often from month to month. */
function everyday(): Single[] {
  const { roll, pick } = dice(20261227);
  const rows: Single[] = [];
  for (let date = MOCK_FIRST_DAY; date <= MOCK_LAST_DAY; date = addDays(date, 1)) {
    if (date >= HOLIDAY.from && date <= HOLIDAY.to) continue;
    const day = weekday(date);
    const isWeekend = day >= 5;
    const month = MONTHS.indexOf(date.slice(0, 7));
    const add = (item: string, category: Category, amount: number) => rows.push([date, item, category, amount]);

    if (!isWeekend || roll(3) > 0) add('kafa', 'drinks', pick([200, 200, 250]));
    if (!isWeekend && roll(10) < 2 + month) add(pick(['kafa', 'kafa', 'dvije kafe']), 'drinks', pick([250, 300, 400]));
    if (!isWeekend && roll(5) < 2) add('pekara', 'food', pick([180, 250, 320, 400]));
    if ([1, 3].includes(day) && roll(5) > 0) add(pick(['ručak', 'ručak', 'ćevapi']), 'food', pick([900, 1000, 1200, 1400]));
    if (day === 0 || day === 4) add('namirnice', 'food', 5600 + 10 * roll(420));
    if (day === 5 && roll(5) > 0) add('pijaca', 'food', 1500 + 50 * roll(35));
    if (day % 3 === 0) add('cigarete', 'tobacco', 650);
    if (day === 4 && roll(3) > 0) add(pick(['piće s društvom', 'pivo', 'piće s društvom']), 'drinks', 900 + 50 * roll(16));
    if (day === 6 && roll(5) < 3) add(pick(['dostava hrane', 'dostava hrane', 'pizza']), 'food', 1400 + 50 * roll(18));
    if (roll(12) === 0) add('parking', 'transport', pick([100, 200, 300]));
    if (Number(date.slice(8)) % 11 === 6) add('gorivo', 'transport', 6000 + 100 * roll(16));
  }
  return rows;
}

/** What the two spend together every week: groceries, a coffee out, food that someone brings to the door. */
function together(): [by: MockExpense['by'], ...row: Single][] {
  const { roll, pick } = dice(20260701);
  const rows: [by: MockExpense['by'], ...row: Single][] = [];
  for (let date = MOCK_FIRST_DAY; date <= MOCK_LAST_DAY; date = addDays(date, 1)) {
    if (date >= HOLIDAY.from && date <= HOLIDAY.to) continue;
    const day = weekday(date);
    const month = MONTHS.indexOf(date.slice(0, 7));
    const add = (item: string, category: Category, amount: number, currency?: Currency) => rows.push([pick(['me', 'partner']), date, item, category, amount, currency]);

    if (day === 2) add('namirnice', 'food', 4200 + 10 * roll(230));
    if (day === 5 || (day === 3 && roll(3) > 0) || (day === 0 && roll(8) < month)) add('kafa vani', 'drinks', pick([500, 600, 600, 750]));
    if (day === 4 || (day === 1 && roll(8) < 2 + month)) add('dostava hrane', 'food', pick([1200, 1350, 1450, 1650]));
    if (date.endsWith('-09')) add('kućna hemija', 'other', 1800 + 10 * roll(90));
    if (date.endsWith('-14')) add('HBO Max', 'entertainment', 599, 'EUR');
  }
  return rows;
}

const regular: Single[] = monthly.flatMap(([day, item, category, amounts, currency]) =>
  MONTHS.flatMap((month, index): Single[] => {
    const amount = amounts[index]!;
    return amount === 0 ? [] : [[`${month}-${String(day).padStart(2, '0')}`, item, category, amount, currency]];
  }),
);

const toExpense = (space: MockExpense['space'], by: MockExpense['by'], [date, item, category, amount, currency = 'BAM']: Single): MockExpense => ({ space, by, date, item, category, amount, currency });

/** All of them, oldest first. On one day in the order in which they were added. */
export const mockExpenses: MockExpense[] = [
  ...[...regular, ...everyday(), ...singles].map((row) => toExpense('private', 'me', row)),
  ...[...group, ...together()].map(([by, ...row]) => toExpense('group', by, row)),
].sort((a, b) => (a.date < b.date ? -1 : a.date > b.date ? 1 : 0));
