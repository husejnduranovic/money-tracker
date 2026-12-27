import { amountToInput, todayInSarajevo, type ExpenseInput, type SuggestedExpense, type Suggestions } from '@money-tracker/shared';

// Sentences that the owner marked as wrongly read. They stay in this browser and are never sent to our server. The
// file from Profil goes into apps/api/evals/private, which git ignores, and has the format of the eval sentences.

/** One sentence, and what the AI answered. */
export interface Reading {
  text: string;
  today: string;
  answer: Suggestions;
}

/** What the AI suggested for one row, and what the user saved in its place. */
export interface SavedRow {
  suggested: SuggestedExpense;
  saved: ExpenseInput;
}

export type WrongReading = ReturnType<typeof toSentence>;

/** The correct answer is what the user saved. "check" says what a person still has to look at. */
export function toSentence({ text, today, answer }: Reading, rows: SavedRow[] | null) {
  const check: string[] = [];
  const expect = (rows ?? []).map(({ suggested, saved }) => {
    // The user filled in what the AI left empty. We can't know if the sentence said it.
    const filledIn = (what: string, value: string) => check.push(`"${saved.item}": the ${what} ${value} was filled in by hand. If the sentence says it, write it in place of null`);
    const amount = amountToInput(saved.amount);
    const noAmount = suggested.amount === null && !suggested.unconfirmed;
    if (noAmount) filledIn('amount', amount);
    if (suggested.date === null) filledIn('date', saved.date);
    return {
      item: saved.item,
      amount: noAmount ? null : amount,
      currency: suggested.otherCurrency ? ('BAM' as const) : saved.currency,
      category: saved.category,
      date: suggested.date === null ? null : saved.date,
      otherCurrency: suggested.otherCurrency,
    };
  });
  const unchanged = rows?.length === answer.expenses.length && rows.every(({ suggested, saved }) => isSame(suggested, saved));
  if (!rows) check.push('Nothing was saved. If the sentence has an expense, write it in "expect"');
  else if (unchanged) check.push('It was saved as the AI read it. Correct "expect"');
  if (answer.unusedNumbers.length > 0) check.push(`Belongs to no expense: ${answer.unusedNumbers.join('; ')}. Is one missing in "expect"?`);
  return { origin: 'real' as const, today, text, ...(check.length > 0 && { check }), expect, wrongAnswer: answer };
}

const isSame = (suggested: SuggestedExpense, saved: ExpenseInput) =>
  (['item', 'amount', 'currency', 'category', 'date'] as const).every((field) => suggested[field] === saved[field]);

export const readingOf = (text: string, answer: Suggestions): Reading => ({ text, answer, today: todayInSarajevo() });

/** Each person has their own list, also when two people use one browser. */
const keyOf = (userId: string) => `wrong-readings:${userId}`;

export function wrongReadings(userId: string): WrongReading[] {
  try {
    const list: unknown = JSON.parse(localStorage.getItem(keyOf(userId)) ?? '[]');
    return Array.isArray(list) ? (list as WrongReading[]) : [];
  } catch {
    return []; // no storage in this browser, or something else wrote there
  }
}

/** Keeps one sentence. The same sentence from the same day replaces the one before. False when the browser refused. */
export function keepWrongReading(userId: string, sentence: WrongReading): boolean {
  const others = wrongReadings(userId).filter(({ text, today }) => text !== sentence.text || today !== sentence.today);
  try {
    localStorage.setItem(keyOf(userId), JSON.stringify([...others, sentence]));
    return true;
  } catch {
    return false;
  }
}

export function forgetWrongReadings(userId: string): void {
  try {
    localStorage.removeItem(keyOf(userId));
  } catch {
    // Without storage there is nothing to forget.
  }
}
