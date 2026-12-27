// People type "jučer kafa s Emirom 3 KM". In lists we show "Kafa s Emirom". What they typed is never changed in the
// database: it stands as a small note when an expense is open.

const LONGEST = 34;

const DAYS = /^(danas|juče|jučer|jucer|sinoć|sinoc|prekjučer|prekjucer|u (ponedjeljak|utorak|srijedu|četvrtak|cetvrtak|petak|subotu|nedjelju))(?=[\s,:]|$)[\s,:]*/i;
const VERBS = /^(platio|platila|kupio|kupila|uzeo|uzela|potrošio|potrošila|potrosio|potrosila)( sam)?( za)?\s+/i;
/** "3 KM", "po 4 marke", "12,50 eura". A number without a currency can be a part of the name, so it stays. */
const PRICES = /(^|\s)(po\s+|za\s+)?\d+([.,]\d{1,2})?\s*(km|bam|mark[aeiu]|maraka|eur|eura?|euro|€|feninga?)(?=[\s,.;)]|$)/gi;
const BREAK = /\s*[,;(]\s*|\s+(jer|zato|da|dok|kad|što|sto)\s+/;
/** Small words that can't stand at the end of a name. */
const DANGLING = /\s+(i|u|na|za|s|sa|od|do|kod|po|te|pa|a|ili|iz|uz)$/i;
const QUANTITY = /^(\d+(\s*[x×])?|dva|dvije|dvoje|tri|troje|četiri|cetiri|pet|šest|sest|sedam|osam|devet|deset)\s+/i;

/** "iPhone" stays as it is. */
const capital = (text: string) => (/^\p{Ll}\p{Lu}/u.test(text) ? text : text.charAt(0).toLocaleUpperCase('bs') + text.slice(1));

/** Capital letters and the marks on č, ć, š, ž and đ don't matter: "caj" and "Čaj" become the same. */
export const simplify = (text: string) => text.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase().replaceAll('đ', 'd');

function shorten(text: string): string {
  if (text.length <= LONGEST) return text;
  const front = text.split(BREAK)[0]!.trim();
  let short = front.length >= 3 ? front : text;
  while (short.length > LONGEST && short.includes(' ')) short = short.slice(0, short.lastIndexOf(' '));
  if (short.length > LONGEST) short = short.slice(0, LONGEST); // one very long word
  while (DANGLING.test(short)) short = short.replace(DANGLING, '');
  return short;
}

/** A short name with a capital letter, without the day and the price. Never empty for a text that isn't empty. */
export function cleanName(item: string): string {
  const whole = item.trim().replace(/\s+/g, ' ');
  const name = whole.replace(DAYS, '').replace(VERBS, '').replace(PRICES, '$1').replace(/\s+/g, ' ').replace(/^[\s.,;:!-]+|[\s.,;:!-]+$/g, '');
  return capital(shorten(name) || shorten(whole));
}

const withoutQuantity = (name: string) => name.replace(QUANTITY, '') || name;

/**
 * The same thing written in different ways gets the same key: "kafa", "Kafu" and "dvije kafe". The last vowel is
 * left out, because that is where our words change. Short words stay whole.
 */
export function nameKey(item: string): string {
  return simplify(withoutQuantity(cleanName(item)))
    .split(' ')
    .map((word) => (word.length >= 4 ? word.replace(/[aeiou]$/, '') : word))
    .join(' ');
}

export interface NameGroup<One> {
  key: string;
  name: string;
  count: number;
  amount: number;
  expenses: One[];
}

/** Equal things together, the largest sum first. The name is the most frequent way of writing it. */
export function groupByName<One extends { item: string; amount: number }>(expenses: readonly One[]): NameGroup<One>[] {
  const groups = new Map<string, One[]>();
  for (const expense of expenses) {
    const key = nameKey(expense.item);
    const group = groups.get(key);
    if (group) group.push(expense);
    else groups.set(key, [expense]);
  }
  return [...groups]
    .map(([key, list]) => ({ key, name: commonName(list), count: list.length, amount: list.reduce((sum, { amount }) => sum + amount, 0), expenses: list }))
    .sort((a, b) => b.amount - a.amount || a.name.localeCompare(b.name, 'bs'));
}

function commonName(list: readonly { item: string }[]): string {
  if (list.length === 1) return cleanName(list[0]!.item);
  const counts = new Map<string, number>();
  for (const { item } of list) {
    const name = capital(withoutQuantity(cleanName(item)));
    counts.set(name, (counts.get(name) ?? 0) + 1);
  }
  return [...counts].reduce((best, one) => (one[1] > best[1] ? one : best))[0];
}
