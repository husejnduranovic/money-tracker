import { amountToInput, parseAmount } from '@money-tracker/shared';

// Reads the amounts in a message in plain code, so that an amount from the model can be compared
// with what is really written. It doesn't know what the numbers are for; that is the model's work.
// When a text can be read in more than one way, every reading is allowed: none of them is invented.

/** An amount in a message: where it is, and the ways to read it, in feninga or cents. */
export interface FoundNumber {
  start: number;
  end: number;
  values: number[];
  /** Other ways to read parts of it: "dvadeset i jedan" can be 21, but also 20 and 1. */
  parts: { start: number; end: number; value: number; unitStart: number | null }[];
}

/** Small letters, no č/ć/š/ž/đ marks, single spaces. Line breaks stay, because they separate things. */
export function simplify(text: string): string {
  return text
    .normalize('NFD')
    .replace(/\p{M}/gu, '')
    .toLowerCase()
    .replaceAll('đ', 'd')
    .replace(/\s*\n\s*/g, '\n')
    .replace(/[^\S\n]+/g, ' ')
    .trim();
}

const words = new Map<string, number>();
const define = (value: number, ...names: string[]) => names.forEach((name) => words.set(name, value));

define(1, 'jedan', 'jedna', 'jedno', 'jednu', 'one');
define(2, 'dva', 'dvije', 'dvi', 'dve', 'two');
define(3, 'tri', 'three');
define(4, 'cetiri', 'cetri', 'four');
define(5, 'pet', 'five');
define(6, 'sest', 'six');
define(7, 'sedam', 'seven');
define(8, 'osam', 'eight');
define(9, 'devet', 'nine');
define(10, 'deset', 'ten');
define(100, 'sto', 'stotinu', 'stotina', 'stotinjak', 'stotinak', 'stotka', 'stotku', 'hundred');
// Said in many ways: "dvanaest", "dvanest", "dvanes".
['jedan', 'dvan', 'trin', 'cetrn', 'petn', 'sesn', 'sedamn', 'osamn', 'devetn'].forEach((stem, index) => {
  for (const ending of ['aest', 'est', 'aes', 'es']) define(11 + index, stem + ending);
});
['dva', 'tri', 'cetr', 'pe', 'sez', 'sedam', 'osam', 'deve'].forEach((stem, index) => {
  for (const ending of ['deset', 'dest', 'des']) define(20 + 10 * index, stem + ending);
});
define(20, 'dvaest', 'dvaes');
define(30, 'triest', 'tries');
define(40, 'cetres', 'cetrest');
define(60, 'seset');
['dvje', 'tri', 'cetiri', 'pet', 'sest', 'sedam', 'osam', 'devet'].forEach((stem, index) => {
  define(200 + 100 * index, `${stem}sto`);
});
define(200, 'dvjesta', 'dvesto', 'dvesta');
define(300, 'trista');
define(400, 'cetristo');
define(600, 'sesto');
for (const [stem, value] of [['pet', 5], ['deset', 10], ['dvadeset', 20], ['pedeset', 50]] as const) {
  define(value, `${stem}ica`, `${stem}icu`);
}
['eleven', 'twelve', 'thirteen', 'fourteen', 'fifteen', 'sixteen', 'seventeen', 'eighteen', 'nineteen'].forEach(
  (name, index) => define(11 + index, name),
);
['twenty', 'thirty', 'forty', 'fifty', 'sixty', 'seventy', 'eighty', 'ninety'].forEach((name, index) =>
  define(20 + 10 * index, name),
);

const THOUSAND = /^(h?iljad(a|e|u|arka|arku)|hilj|tisuc[aeu]|som|soma|somova|thousand)$/;
const HUNDRED = /^(stotin[ae]|hundred)$/;
/** Hundreds after which "i po" means fifty more. After "sto" it can also be half a mark. */
const WHOLE_HUNDRED = /^(stotin.*|stotk[au]|hundred)$/;
const UNIT = /^(km|bam|mark[aeiu]|maraka|eur|eur[aio]|evr[aio]|€)$/;
/** "Kafa marku" is 1 KM. */
const ONE_UNIT = /^(marka|marku|euro|evro)$/;
const FENING = /^(fening[aei]?|cent[aei]?|cents)$/;
const AND = /^(i|and)$/;
const HALF = /^(po|pola?|half)$/;
/** In "mlijeko 2 500 ml" the 500 isn't part of an amount. */
const SMALL_MEASURE = /^(g|gr|gram\w*|dag|deka|ml|dl|cl|kom|komad\w*)$/;
const MEASURE = /^(kg|kil\w*|l|lit\w*|m|met\w*|sat\w*)$/;

const KM_WORD = /^(km|bam|mark[aeiu]|maraka|fening[aei]?)$/;
const EURO_WORD = /^(€|eur|eur[aio]|eurima|euric\w*|evr[aio]|evrima|evric\w*|jur[ao]|ojr[ao]|cent[aei]?|cents)$/;
const OTHER_WORD = /^(\$|£|usd|dolar\w*|dollars?|gbp|funt\w*|pounds?|chf|fran(ak|k)\w*|kun[aeu]|hrk|rsd|din|dinar\w*|krun\w*)$/;

/** A word as a number: "dvadeset", "dvadesetpet", "petnaestak". */
function wordValue(word: string): number | undefined {
  const known = words.get(word);
  if (known !== undefined) return known;
  const about = word.endsWith('ak') ? words.get(word.slice(0, -2)) : undefined;
  if (about !== undefined && about >= 10) return about; // "petak" is a day, not about five
  for (let length = word.length - 3; length >= 5; length--) {
    const tens = words.get(word.slice(0, length));
    const ones = words.get(word.slice(length));
    if (tens && ones && tens >= 20 && tens < 100 && ones < 10) return tens + ones;
  }
  return undefined;
}

interface Token {
  text: string;
  start: number;
  end: number;
  /** Follows the token before it directly, or after one space or "-". */
  joined: boolean;
}

function toTokens(text: string): Token[] {
  const tokens: Token[] = [];
  const add = (word: string, start: number) => {
    const between = text.slice(tokens.at(-1)?.end ?? 0, start);
    tokens.push({ text: word, start, end: start + word.length, joined: /^[ -]?$/.test(between) });
  };
  for (const { 0: match, index } of text.matchAll(/\d+(?:[.,]\d+)*|\p{L}+|[€$£]/gu)) {
    // "dvaipo" is "dva" and "ipo"
    const stem = match.endsWith('ipo') ? match.slice(0, -3) : '';
    if (stem && (wordValue(stem) !== undefined || THOUSAND.test(stem) || ONE_UNIT.test(stem))) {
      add(stem, index);
      add('ipo', index + stem.length);
    } else {
      add(match, index);
    }
  }
  return tokens;
}

/** One way to read a piece of the text: from one token up to another, in feninga or cents. */
interface Piece {
  value: number;
  from: number;
  to: number;
  /** Only counts if the quote has the currency too: "120 KM" in "za 4 120 KM". */
  needsUnit: boolean;
}

interface Read {
  /** Empty when it isn't clear, as in "1,234". */
  values: number[];
  at: number;
  /** What "i po" can add here. */
  halves: number[];
  /** Other ways to read parts of it, when it may be more than one number. */
  pieces: Piece[];
}

/** A message, read once. Every check below uses it. */
export interface ReadMessage {
  /** Simplified. */
  text: string;
  tokens: Token[];
  numbers: FoundNumber[];
}

export function readMessage(message: string): ReadMessage {
  const text = simplify(message);
  const tokens = toTokens(text);
  return { text, tokens, numbers: findNumbers(tokens) };
}

/** Finds every amount. */
function findNumbers(tokens: Token[]): FoundNumber[] {
  /** The token at a position, if it continues what is before it. */
  const next = (at: number): string => (tokens[at]?.joined ? tokens[at].text : '');
  const isNumber = (token: string) => /^\d/.test(token) || wordValue(token) !== undefined;

  /** "dvadeset pet", "sto i dvadeset": whole numbers below 1000 in words. */
  function readWords(at: number): Read | null {
    const first = wordValue(tokens[at]?.text ?? '');
    if (first === undefined) return null;
    let value = first;
    const pieces: Piece[] = [{ value: first * 100, from: at, to: at + 1, needsUnit: false }];
    at++;
    if (value < 10 && HUNDRED.test(next(at))) {
      value *= 100;
      at++;
      pieces[0] = { ...pieces[0]!, value: value * 100, to: at };
    }
    for (;;) {
      const skip = AND.test(next(at)) ? 1 : 0;
      const more = wordValue(next(at + skip));
      const fits =
        more !== undefined &&
        ((value % 100 === 0 && more < 100) || (value % 100 >= 20 && value % 10 === 0 && more < 10));
      if (!fits) break;
      value += more;
      at += skip + 1;
      const last = pieces.at(-1)!;
      // "Dvadeset i jedan" can be two numbers. "Dvadeset jedan" is one.
      if (skip) pieces.push({ value: more * 100, from: at - 1, to: at, needsUnit: false });
      else pieces[pieces.length - 1] = { ...last, value: last.value + more * 100, to: at };
    }
    const lastWord = tokens[at - 1]!.text;
    const halves = WHOLE_HUNDRED.test(lastWord) ? [5000] : lastWord === 'sto' ? [5000, 50] : [50];
    return { values: [value * 100], at, halves, pieces: pieces.length > 1 ? pieces : [] };
  }

  /** "120 KM" as an amount of its own, at the end of something longer. */
  function lastWithUnit(at: number): Piece[] {
    const value = parseAmount(tokens[at]!.text);
    return value !== null && UNIT.test(next(at + 1)) ? [{ value, from: at, to: at + 2, needsUnit: true }] : [];
  }

  /** "1.200", "1 200", "12,50", "15k". */
  function readDigits(at: number): Read | null {
    let digits = tokens[at]?.text ?? '';
    if (!/^\d/.test(digits)) return null;
    at++;
    let pieces: Piece[] = [];
    if (/^[1-9]\d{0,2}$/.test(digits)) {
      while (/^\d{3}(,\d{1,2})?$/.test(next(at)) && !digits.includes(',') && !SMALL_MEASURE.test(next(at + 1))) {
        digits += next(at);
        pieces = lastWithUnit(at);
        at++;
      }
    }
    const value = parseAmount(digits);
    if (value === null) return { values: [], at, halves: [], pieces };
    if (next(at) === 'k' && tokens[at]!.start === tokens[at - 1]!.end) {
      return { values: [value, value * 1000], at: at + 1, halves: [50], pieces };
    }
    return { values: [value], at, halves: [50], pieces };
  }

  /** "hiljadu", "dvije hiljade i trista", "2 soma". */
  function readThousands(from: number, count: number, at: number): Read {
    const thousands = count * 1000;
    const skip = AND.test(next(at)) ? 1 : 0;
    const rest = next(at + skip) ? (readWords(at + skip) ?? readDigits(at + skip)) : null;
    const more = rest?.values[0] ?? 0;
    if (!rest || more === 0 || more >= 100_000) return { values: [thousands], at, halves: [50_000], pieces: [] };
    // Can be two numbers: "hiljadu i 5 piva", or the fish in "som 12 KM".
    const apart = skip === 1 || (/^som/.test(tokens[at - 1]!.text) && /^\d/.test(next(at)));
    const pieces = apart
      ? [
          { value: thousands, from, to: at, needsUnit: false },
          { value: more, from: at + skip, to: rest.at, needsUnit: false },
        ]
      : /^\d/.test(next(at))
        ? lastWithUnit(rest.at - 1)
        : [];
    return { values: [thousands + more], at: rest.at, halves: rest.halves, pieces: [...pieces, ...rest.pieces] };
  }

  function readOne(from: number): Read | null {
    const token = tokens[from]?.text ?? '';
    let read: Read | null;
    if (HALF.test(token) && token !== 'po' && (UNIT.test(next(from + 1)) || THOUSAND.test(next(from + 1)))) {
      read = { values: [50], at: from + 1, halves: [], pieces: [] };
    } else if (THOUSAND.test(token)) {
      read = readThousands(from, 100, from + 1);
    } else if (ONE_UNIT.test(token)) {
      read = { values: [100], at: from + 1, halves: [50], pieces: [] };
    } else {
      read = readDigits(from) ?? readWords(from);
      if (read && /^t?ak$/.test(next(read.at))) read.at++; // "20ak"
    }
    if (!read || read.values.length === 0) return read;
    if (!THOUSAND.test(token) && THOUSAND.test(next(read.at))) {
      read = readThousands(from, read.values[0]!, read.at + 1);
    }
    const { halves } = read;
    let { values, at, pieces } = read;
    const value = values[0]!;

    if (FENING.test(next(at)) && value % 100 === 0) return { ...read, values: [value / 100], at: at + 1 };
    if (UNIT.test(next(at))) {
      // In "som 12 KM" the unit belongs to the 12 too.
      pieces = pieces.map((piece) => (piece.to === at ? { ...piece, to: at + 1 } : piece));
      at++;
    }

    // "5 i po", "marka i po", "hiljadu i po"
    const half = next(at) === 'ipo' ? 1 : AND.test(next(at)) && HALF.test(next(at + 1)) ? 2 : 0;
    if (half > 0 && halves.length > 0) {
      const after = next(at + half);
      const more = halves.map((add) => value + add);
      // In "5 i po 2 soka" the "po" can also mean "each", and "5 i pola kile" is something else.
      values = isNumber(after) || MEASURE.test(after) ? [...values, ...more] : more;
      at += half;
      // "Dvije i po hiljade"
      if (THOUSAND.test(next(at))) {
        values = values.map((one) => one * 1000);
        at++;
      }
      if (UNIT.test(next(at))) at++;
      return { values, at, halves, pieces };
    }
    // "2 marke i 50 feninga"
    const skip = AND.test(next(at)) ? 1 : 0;
    const small = next(at + skip) ? (readDigits(at + skip) ?? readWords(at + skip)) : null;
    const cents = small?.values[0] ?? 0;
    if (small && cents > 0 && cents < 10_000 && cents % 100 === 0 && FENING.test(next(small.at))) {
      return { values: [value + cents / 100], at: small.at + 1, halves, pieces };
    }
    return { values, at, halves, pieces };
  }

  const found: (Read & { from: number })[] = [];
  for (let at = 0; at < tokens.length; ) {
    const read = readOne(at);
    if (!read) {
      at++;
      continue;
    }
    // "Dva i pedeset" can be 2,50, but also two numbers.
    const last = found.at(-1);
    const [whole = 0] = last?.values ?? [];
    const [cents = 0] = read.values;
    if (
      last?.values.length === 1 &&
      whole % 100 === 0 &&
      tokens[at]!.joined &&
      tokens.slice(last.at, at).every(({ text: word, joined }) => joined && AND.test(word)) &&
      cents >= 1000 &&
      cents < 10_000 &&
      cents % 100 === 0
    ) {
      last.pieces.push(
        { value: whole, from: last.from, to: last.at, needsUnit: false },
        { value: cents, from: at, to: read.at, needsUnit: false },
      );
      last.values = [whole + cents / 100];
      last.at = read.at;
    } else {
      found.push({ ...read, from: at });
    }
    at = read.at;
  }
  return found.map(({ values, pieces, from, at }) => ({
    start: tokens[from]!.start,
    end: tokens[at - 1]!.end,
    values,
    parts: pieces.map((piece) => ({
      start: tokens[piece.from]!.start,
      end: tokens[piece.to - 1]!.end,
      value: piece.value,
      unitStart: piece.needsUnit ? tokens[piece.to - 1]!.start : null,
    })),
  }));
}

/** A place in the simplified message. */
export interface Span {
  start: number;
  end: number;
}
export const overlap = (a: Span, b: Span) => a.start < b.end && a.end > b.start;

/** Where the message says this amount in the quoted words. Without such a place there is a problem. */
export function findAmount(
  quote: string,
  amount: string,
  { text, numbers }: ReadMessage,
): { spans: Span[]; problem: string | null } {
  const wanted = simplify(quote);
  if (wanted === '' || !text.includes(wanted)) {
    return {
      spans: [],
      problem: 'amountText is not in the message. Copy it exactly, or use null if no amount was said',
    };
  }
  const value = parseAmount(amount) ?? -1;
  const spans: Span[] = [];
  let problem = 'amountText has no number in it. Quote the amount, or use null if no amount was said';
  for (let start = text.indexOf(wanted); start >= 0; start = text.indexOf(wanted, start + 1)) {
    const place = { start, end: start + wanted.length };
    const quoted = numbers.filter((number) => overlap(number, place));
    const [number] = quoted;
    if (!number) continue;
    const part = number.parts.find(
      (one) =>
        one.value === value &&
        place.start >= one.start &&
        place.end <= one.end &&
        (one.unitStart === null || place.end > one.unitStart),
    );
    if (quoted.length > 1) problem = 'amountText has more than one number. Quote only the amount';
    else if (part) spans.push({ start: part.start, end: part.end });
    else if (number.values.includes(value)) spans.push({ start: number.start, end: number.end });
    else problem = 'amount is not the number that amountText says in the message. Quote the whole amount with its currency';
  }
  return { spans, problem: spans.length > 0 ? null : problem };
}

/** Quantities that aren't written as a number, in thousandths. "Par cipela" is one pair, so not here. */
const QUANTITY_WORDS: [RegExp, number][] = [
  [/\b(pola?|half)\b/g, 500],
  [/\b(cetvrt|cetvrtin[aeu]|quarter)\b/g, 250],
  [/\b(kil[oaeu]|lit(ar|ra|re|ru))( i |i)po\b/g, 1500],
  [/\b(oba|obje|obadva|obadvije|both|dvoje|dupl[aeiou])\b/g, 2000],
  [/\btroje\b/g, 3000],
  [/\bcetv[eo]ro\b/g, 4000],
  [/\bpet[eo]ro\b/g, 5000],
  [/\b(tuce|dozen)\b/g, 12_000],
];

/** True when the message says this quantity, somewhere else than where it says the amount. */
export function saysQuantity(thousandths: number, { text, numbers }: ReadMessage, amounts: Span[]): boolean {
  // Not in the amount itself: the "pola" in "žvake pola marke" isn't half a pack.
  const outside = (place: Span) => amounts.some((amount) => !overlap(place, amount));
  const says = (words: RegExp) =>
    [...text.matchAll(words)].some(({ 0: match, index }) => outside({ start: index, end: index + match.length }));
  if (QUANTITY_WORDS.some(([words, value]) => value === thousandths && says(words))) return true;
  const said: (Span & { value: number })[] = numbers.flatMap(({ start, end, values, parts }) => [
    ...values.map((value) => ({ start, end, value: value * 10 })),
    ...parts.map((part) => ({ ...part, value: part.value * 10 })),
  ]);
  // "0,350 kg" has three decimals, which an amount never has.
  for (const { 0: match, 1: whole, 2: decimals, index } of text.matchAll(/(?<![\d.,])(\d+)[.,](\d{3})(?![\d.,])/g)) {
    said.push({ start: index, end: index + match.length, value: Number(whole) * 1000 + Number(decimals) });
  }
  const elsewhere = (value: number) => said.some((one) => one.value === value && outside(one));
  // "Dvije kile i po" is 2.5
  const half = thousandths % 1000 === 500 && says(/\b(i po|ipo|i pola?|and a half)\b/g);
  return elsewhere(thousandths) || (half && elsewhere(thousandths - 500));
}

/** What the model said about one expense, apart from its amount. */
export interface SaidNumbers {
  item: string;
  /** In thousandths. */
  quantity: number;
  day: { count: number | null; day: number | null; month: number | null; year: number | null };
}

type Place = Span & { values: number[] };

/** The ways to read a place, in thousandths. "0,350" has three decimals, which an amount never has. */
export function readingsOf(text: string, { start, end, values }: Place): number[] {
  const decimals = /^(\d+)[.,](\d{3})$/.exec(text.slice(start, end));
  return [...values.map((value) => value * 10), ...(decimals ? [Number(decimals[1]! + decimals[2]!)] : [])];
}

/** Dates in numbers: "24.12.", but not the price "12.50.". Also "24.12" and "24/12", if an expense has that date. */
function findDates(text: string, days: SaidNumbers['day'][]): Span[] {
  const written = [...text.matchAll(/(?<![\d.,])(\d{1,2})\. ?(\d{1,2})\.(?: ?20\d\d(?!\d))?/g)].filter(
    ([, day, month]) => Number(day) >= 1 && Number(day) <= 31 && Number(month) >= 1 && Number(month) <= 12,
  );
  return [
    ...written.map(({ 0: match, index }) => ({ start: index, end: index + match.length })),
    ...days.flatMap((day) => findDate(text, day)),
  ];
}

/** Every place where this date is written in numbers. */
export function findDate(text: string, { day, month }: SaidNumbers['day']): Span[] {
  if (day === null || month === null) return [];
  const date = new RegExp(`(?<![\\d.,])0?${day}[./-] ?0?${month}(?!\\d)(?:[./-] ?(?:20)?\\d\\d(?!\\d))?`, 'g');
  return [...text.matchAll(date)].map(({ 0: match, index }) => ({ start: index, end: index + match.length }));
}

/**
 * Numbers in the message that belong to no expense, as text for the user. Every number that we know from
 * an expense explains one place only: in "3 piva 12, sok 3" the three beers don't explain the price of the juice.
 */
export function findUnusedNumbers(message: ReadMessage, amounts: Span[], expenses: SaidNumbers[]): string[] {
  const { text, tokens, numbers } = message;
  const days = expenses.map(({ day }) => day);
  const dates = findDates(text, days);
  const inDates = dates.flatMap(({ start, end }) => text.slice(start, end).match(/\d+/g) ?? []).map(Number);
  const taken = [...amounts, ...dates];
  const isAmount = (part: Span) => amounts.some(({ start, end }) => start === part.start && end === part.end);

  let places = numbers
    // "Dvadeset i jedan" can be two numbers. When one of them is an amount, the other can be left over.
    .flatMap((number): Place[] =>
      number.parts.some(isAmount) ? number.parts.map((part) => ({ ...part, values: [part.value] })) : [number],
    )
    .filter((place) => !taken.some((other) => overlap(place, other)))
    // "Jednu kafu" says nothing more than "kafu".
    .filter(({ start, end }) => {
      const after = tokens.find((token) => token.start >= end);
      return !(/^(jedan|jedna|jedno|jednu|one)$/.test(text.slice(start, end)) && after?.joined && /^\p{L}/u.test(after.text));
    })
    // "Prije 3 dana"
    .filter(
      (place) =>
        !/^ ?(dan|day|sedmic|nedjelj|tjed|week)/.test(text.slice(place.end)) ||
        !days.some(({ count }) => count !== null && readingsOf(text, place).includes(count * 1000)),
    );

  const explainOne = (readings: number[]) => {
    const found = places.findIndex((place) => readingsOf(text, place).some((value) => readings.includes(value)));
    places = places.filter((_, index) => index !== found);
  };
  for (const { item, quantity } of expenses) {
    const name = readMessage(item);
    const inName = name.numbers.map((number) => readingsOf(name.text, number));
    inName.forEach(explainOne);
    // "2 piva" with the quantity 2 is one number, not two. "Dupla kafa" has none.
    const inWords = QUANTITY_WORDS.some(([words, value]) => value === quantity && text.search(words) >= 0);
    if (quantity === 1000 || inWords || inName.some((readings) => readings.includes(quantity))) continue;
    explainOne(quantity % 1000 === 500 ? [quantity, quantity - 500] : [quantity]); // "dvije kile i po"
  }
  // "12. marta": the month isn't a number here. Expenses on the same day share it.
  for (const part of new Set(days.flatMap(({ day, year }) => [day, year]))) {
    if (part !== null && !inDates.includes(part)) explainOne([part * 1000]);
  }

  return places.map(({ start, end, values: [value] }) =>
    value === undefined ? text.slice(start, end) : amountToInput(value).replace(/,00$/, ''),
  );
}

/** "Prije dvije sedmice", "3 dana nazad". Without such a word, "prošle sedmice" isn't a number of weeks ago. */
export function countsBack({ text }: ReadMessage): boolean {
  return /\b(prije|pre|nazad|unazad|unatrag|ago)\b/.test(text);
}

type Currency = 'km' | 'eur' | 'other';

const kind = (word: string): Currency | null =>
  KM_WORD.test(word) ? 'km' : EURO_WORD.test(word) ? 'eur' : OTHER_WORD.test(word) ? 'other' : null;

const mentionsEuros = ({ text, tokens }: ReadMessage) =>
  tokens.some((token) => kind(token.text) === 'eur') || /\d ?e\b/.test(text);

/** The currency for an expense without an amount. Euros only if the message mentions them. */
export function currencyWithoutAmount(currency: Currency | 'not_said', message: ReadMessage): Currency | 'not_said' {
  if (currency !== 'eur' || mentionsEuros(message)) return currency;
  return message.tokens.some((token) => kind(token.text) === 'other') ? 'other' : 'not_said';
}

/** The currency written next to an amount, or null when there is none. */
function currencyAt({ tokens, numbers }: ReadMessage, span: Span): Currency | null {
  const first = tokens.findIndex(({ start }) => start >= span.start);
  const after = tokens.findIndex(({ start }) => start >= span.end);
  const inside = tokens.slice(first, after < 0 ? undefined : after);
  if (after >= 0 && tokens[after]!.joined) inside.push(tokens[after]!);
  for (const { text: word } of inside) if (kind(word)) return kind(word);
  // "€2" and "KM 20", but not the unit of the amount before
  const before = tokens[first - 1];
  if (!before || !tokens[first]!.joined) return null;
  const taken = numbers.some((number) => overlap(number, before));
  return taken ? null : kind(before.text);
}

/** The one currency written next to an amount, or null when there is none or it isn't certain. */
export function writtenCurrency(message: ReadMessage, amounts: Span[]): Currency | null {
  const [first = null, ...others] = new Set(amounts.map((span) => currencyAt(message, span)));
  return others.length === 0 ? first : null;
}

/** Why the currency can't be right, or null. */
export function currencyProblem(
  currency: Currency | 'not_said',
  message: ReadMessage,
  amounts: Span[],
): string | null {
  const written = amounts.map((span) => currencyAt(message, span));
  if (written.includes(currency === 'not_said' ? 'km' : currency)) return null; // no currency means KM
  if (!written.includes(null)) return 'currency is not the one written next to the amount';
  return currency === 'eur' && !mentionsEuros(message) ? 'currency is "eur", but the message has no euros' : null;
}

/** "Kafa i sok po 3", "kafa i sok 3 svaki", "kafa 3, sok isto": this one price is said for several things. */
export function isPriceOfEach({ text, numbers }: ReadMessage, price: Span): boolean {
  const before = text.slice(0, price.start);
  const next = numbers.find(({ start }) => start >= price.end);
  const after = text.slice(price.end, next?.start);
  return (
    (/\b(po|svak\w*|each) ?$/.test(before) && !/\bi po ?$/.test(before)) ||
    /^ ?(svak\w*\b(?! (dan|put|jutro|vece|sedmic|mjesec))|each|komad|po (kom|osob|glav))/.test(after) ||
    // Not in "kafa 3, burek isto 4": there the burek has a price of its own.
    (next ? /\b(isto|same)\b(?! ?$)/ : /\b(isto|same)\b/).test(after)
  );
}
