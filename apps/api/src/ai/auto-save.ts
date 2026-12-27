import { eurCentsToFeninga } from '@money-tracker/shared';
import { mayNotBeSpent } from './money-words.js';
import { findAmount, findDate, isPriceOfEach, overlap, readingsOf, readMessage, simplify, type Span } from './numbers.js';
import { toThousandths } from './quantity.js';
import { toSuggestion } from './suggest.js';
import type { CheckedAnswer, CheckedExpense } from './text-answer.js';

// Decides whether expenses may be saved without a preview (decision 21 in docs/plan.md).
// AUTO-SAVE IS OFF. Only the evals use this file, to show what it would do. The app never calls it.
// It is stricter than the notice in the preview: when in doubt, the user sees the preview.
// Don't loosen a condition without asking the owner.

/** No single expense above this is saved without a preview: 300 KM, in feninga. */
const LIMIT = 30_000;

/** Why the preview must open. */
export const BLOCKERS = {
  corrected: "Claude's first answer didn't pass our checks",
  amount: 'an amount is missing, not confirmed, or in another currency',
  ambiguous: 'the text can be read in more than one way',
  shared: 'a price could belong to more than one expense, or it is not clear if it is for one piece',
  number: 'a number in the text is not explained',
  date: 'a date is not clear',
  limit: 'an expense is over 300 KM',
  name: 'an expense has no name',
  money: "it isn't clear that the money was spent, or the text has a word such as \"vratio\" or \"dao\"",
} as const;
export type Blocker = keyof typeof BLOCKERS;

/** Another day than today, also when the model didn't report it. */
const OTHER_DAY =
  /\b(jucer|juce|prekjucer|prekjuce|sinoc|preksinoc|prije|pre|prosl\w*|nazad|unazad|ponedjelj\w*|utor\w*|srijed\w*|cetvrt(ak|ka|kom)|petak|petka|petkom|subot\w*|nedjelj\w*|vikend\w*|yesterday|ago|last|(mon|tues|wednes|thurs|fri|satur|sun)day)\b/;
const MONTH = /^\.? ?(januar|februar|mart|april|maj|jun|jul|avgust|august|septemb|oktob|novemb|decemb)/;
/** What can stand before "2 kafe". After another word, as in "sok jedan gorivo", the number can be its price. */
const BEFORE_QUANTITY =
  /^(i|a|and|plus|jos|sam|smo|je|kupi\w*|popi\w*|pojeo|pojela|uze\w*|plati\w*|danas|jucer|jutros|veceras|sinoc|za|km|bam|mark\w*|eur\w*|€|\d.*)$/;
const MEASURE = /^(x|kg|g|gr|gram\w*|dag|deka|kil\w*|l|dl|cl|ml|lit\w*|kom|komad\w*|kut\w*|pakl\w*|pak\w*|flas\w*)$/;

/** Everything that stands in the way of saving without a preview. Empty means it may be saved. */
export function autoSaveBlockers(
  original: string,
  { expenses, problems }: CheckedAnswer,
  { corrected, today }: { corrected: boolean; today: string },
): Blocker[] {
  const blockers = new Set<Blocker>();
  const message = readMessage(original);
  const { text } = message;
  if (corrected || problems.length > 0) blockers.add('corrected');
  if (message.numbers.some(({ values, parts }) => values.length !== 1 || parts.length > 0)) blockers.add('ambiguous');

  // Two checks that don't depend on each other: what Claude says, and a list of words.
  if (expenses.some(({ money }) => money !== 'spent') || mayNotBeSpent(original)) blockers.add('money');

  for (const expense of expenses.filter(({ money }) => money !== 'received')) {
    const { amount, currency, date } = toSuggestion(expense, today);
    if (expense.item.trim() === '') blockers.add('name');
    if (date === null) blockers.add('date');
    if (amount === null) blockers.add('amount');
    else if ((currency === 'EUR' ? eurCentsToFeninga(amount) : amount) > LIMIT) blockers.add('limit');
  }
  // A day in the text that no expense has, or a day that the text doesn't name.
  const otherDay = expenses.some(({ day }) => day.said !== 'not_said' && day.said !== 'today');
  const daysInText = OTHER_DAY.test(text) || /(?<!\d)\d{1,2}\. ?\d{1,2}\./.test(text) || expenses.some(({ day }) => day.said === 'date');
  if (otherDay !== daysInText) blockers.add('date');

  const unexplained = message.numbers.filter((number) => !expenses.some((one) => explains(one, number, message)));

  // Every expense needs a place of its own where its price is written, and not one that says how many.
  const spans = expenses.map(({ amount, amountText }) =>
    amount === null || amountText === null ? [] : findAmount(amountText, amount, message).spans,
  );
  const prices = onePlaceEach(
    spans.map((places) => {
      const free = places.filter((place) => unexplained.some((number) => overlap(number, place)));
      return free.length > 0 ? free : places;
    }),
  );
  if (!prices) blockers.add('shared');
  expenses.forEach(({ item, priceFor, quantity }, index) => {
    const several = priceFor === 'one' && quantity !== '1';
    for (const span of spans[index]!) {
      const forEach = isPriceOfEach(message, span);
      // "Dvije kafe 4" is 4 in total, and "kafa i sok po 3" is 6: here "each" must be written, and only then.
      if (forEach !== several || (forEach && spans.filter((other) => other.some(({ start }) => start === span.start)).length > 1)) {
        blockers.add('shared');
      }
      // The price must not be a number from the name, or from a date.
      if (placesOf(text, item).some((name) => overlap(name, span))) blockers.add('ambiguous');
      if (expenses.some(({ day }) => findDate(text, day).some((date) => overlap(date, span)))) blockers.add('ambiguous');
    }
  });

  if (unexplained.some((number) => !prices?.some((price) => overlap(price, number)))) blockers.add('number');
  return [...blockers];
}

/** A different place for every list, or null when there aren't enough. Empty lists don't need one. */
function onePlaceEach(lists: Span[][]): Span[] | null {
  const owner = new Map<number, number>(); // where a place starts, and which list has it
  const give = (index: number, tried: Set<number>): boolean =>
    lists[index]!.some(({ start }) => {
      if (tried.has(start)) return false;
      tried.add(start);
      const current = owner.get(start);
      if (current !== undefined && !give(current, tried)) return false;
      owner.set(start, index);
      return true;
    });
  if (!lists.every((list, index) => list.length === 0 || give(index, new Set()))) return null;
  return [...owner].map(([start, index]) => lists[index]!.find((span) => span.start === start)!);
}

/** Every place where the message has exactly this name. */
function placesOf(text: string, name: string): Span[] {
  const wanted = simplify(name);
  const places: Span[] = [];
  if (wanted === '') return places;
  for (let start = text.indexOf(wanted); start >= 0; start = text.indexOf(wanted, start + 1)) {
    places.push({ start, end: start + wanted.length });
  }
  return places;
}

/** True when this very place is part of the name, the quantity or the day of the expense. */
function explains(
  { item, quantity, day }: CheckedExpense,
  number: Span & { values: number[] },
  { text, tokens }: ReturnType<typeof readMessage>,
): boolean {
  const before = text.slice(0, number.start);
  const after = text.slice(number.end);
  const readings = readingsOf(text, number);

  if (placesOf(text, item).some(({ start, end }) => start <= number.start && end >= number.end)) return true;

  // The same date twice can be a date and a price: "3.5. gorivo 60, kafa 3.5".
  const dates = findDate(text, day);
  if (dates.length === 1 && overlap(dates[0]!, number)) return true;
  if (day.day !== null && readings.includes(day.day * 1000) && MONTH.test(after)) return true;
  if (day.count !== null && readings.includes(day.count * 1000)) {
    const word = /^ ?(dan|dana|days?|sedmic[aeu]|nedjelj[aeu]|weeks?)\b( (nazad|unazad|ranije|ago)\b)?/.exec(after);
    if (word && (word[2] || /\b(prije|pre) $/.test(before))) return true;
  }

  // The quantity counts only right next to the name: "2 kafe", "1 kg jabuka", "mlijeko 1 l".
  if (!readings.includes(toThousandths(quantity))) return false;
  const words = simplify(item).match(/\p{L}+/gu) ?? [];
  const isName = (word = '') => words.some((one) => one === word || (one.length > 2 && word.startsWith(one.slice(0, 3))));
  const next = tokens.findIndex(({ start }) => start >= number.end);
  const [first, second] = next < 0 ? [] : tokens.slice(next, next + 2);
  if (!first?.joined && first?.text !== 'x') return false;
  const previous = tokens.findLast(({ end }) => end <= number.start);
  const own = tokens.find(({ start }) => start >= number.start);
  const measured = MEASURE.test(first?.text ?? '');
  if (measured && isName(previous?.text)) return true;
  if (previous && own?.joined && !BEFORE_QUANTITY.test(previous.text)) return false;
  return isName(first?.text) || (measured && second?.joined === true && isName(second.text));
}
