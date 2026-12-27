import { parseAmount } from '@money-tracker/shared';

// Reads the amounts in a message in plain code, so that an amount from the model can be compared
// with what is really written. It doesn't know what the numbers are for; that is the model's work.

/** An amount in a message: where it is, and the ways to read it, in feninga or cents. */
export interface FoundNumber {
  start: number;
  end: number;
  values: number[];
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
define(100, 'sto', 'stotinu');
// Said in many ways: "dvanaest", "dvanest", "dvanes".
['jedan', 'dvan', 'trin', 'cetrn', 'petn', 'sesn', 'sedamn', 'osamn', 'devetn'].forEach((stem, index) => {
  for (const ending of ['aest', 'est', 'aes', 'es']) define(11 + index, stem + ending);
});
['dva', 'tri', 'cetr', 'pe', 'sez', 'sedam', 'osam', 'deve'].forEach((stem, index) => {
  for (const ending of ['deset', 'dest', 'des']) define(20 + 10 * index, stem + ending);
});
define(20, 'dvaest', 'dvaes');
define(30, 'triest', 'tries');
define(60, 'seset');
['dvje', 'tri', 'cetiri', 'pet', 'sest', 'sedam', 'osam', 'devet'].forEach((stem, index) => {
  define(200 + 100 * index, `${stem}sto`);
});
define(200, 'dvjesta', 'dvesto', 'dvesta');
define(300, 'trista');
define(600, 'sesto');
['eleven', 'twelve', 'thirteen', 'fourteen', 'fifteen', 'sixteen', 'seventeen', 'eighteen', 'nineteen'].forEach(
  (name, index) => define(11 + index, name),
);
['twenty', 'thirty', 'forty', 'fifty', 'sixty', 'seventy', 'eighty', 'ninety'].forEach((name, index) =>
  define(20 + 10 * index, name),
);

const THOUSAND = /^(hiljad[aeu]|tisuc[aeu]|som|soma|somova|thousand)$/;
const HUNDRED = /^(stotin[ae]|hundred)$/;
const UNIT = /^(km|bam|mark[aeiu]|maraka|eur|eur[aio]|evr[aio]|€)$/;
/** "Kafa marku" is 1 KM. */
const ONE_UNIT = /^(marka|marku|euro|evro)$/;
const FENING = /^(fening[aei]?|cent[aei]?|cents)$/;
const AND = /^(i|and)$/;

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

/** Finds every amount in a simplified text. */
export function findNumbers(text: string): FoundNumber[] {
  const tokens: Token[] = [];
  for (const { 0: match, index } of text.matchAll(/\d+(?:[.,]\d+)*|\p{L}+|€/gu)) {
    const end = tokens.at(-1)?.end ?? 0;
    tokens.push({ text: match, start: index, end: index + match.length, joined: /^[ -]?$/.test(text.slice(end, index)) });
  }
  /** The token at a position, if it continues what is before it. */
  const next = (at: number): string => (tokens[at]?.joined ? tokens[at].text : '');
  const isNumber = (token: string) => /^\d/.test(token) || wordValue(token) !== undefined;

  /** "dvadeset pet", "sto i dvadeset": whole numbers below 1000 in words. */
  function readWords(at: number): { value: number; at: number } | null {
    const first = wordValue(tokens[at]?.text ?? '');
    if (first === undefined) return null;
    let value = first;
    at++;
    if (value < 10 && HUNDRED.test(next(at))) {
      value *= 100;
      at++;
    }
    for (;;) {
      const skip = AND.test(next(at)) ? 1 : 0;
      const more = wordValue(next(at + skip));
      const fits =
        more !== undefined &&
        ((value % 100 === 0 && more < 100) || (value % 100 >= 20 && value % 10 === 0 && more < 10));
      if (!fits) return { value: value * 100, at };
      value += more;
      at += skip + 1;
    }
  }

  /** "1.200", "1 200", "12,50". The value is null when it isn't clear, as in "1,234". */
  function readDigits(at: number): { value: number | null; at: number } | null {
    let digits = tokens[at]?.text ?? '';
    if (!/^\d/.test(digits)) return null;
    at++;
    if (/^[1-9]\d{0,2}$/.test(digits)) {
      while (/^\d{3}(,\d{1,2})?$/.test(next(at)) && !digits.includes(',')) digits += next(at++);
    }
    return { value: parseAmount(digits), at };
  }

  function readOne(at: number): { value: number | null; at: number } | null {
    const token = tokens[at]?.text ?? '';
    let value: number | null;
    if (/^(pola?|half)$/.test(token) && (UNIT.test(next(at + 1)) || THOUSAND.test(next(at + 1)))) {
      value = 50;
      at++;
    } else if (THOUSAND.test(token)) {
      value = 100; // "hiljadu": the multiplying is below
    } else if (ONE_UNIT.test(token)) {
      value = 100;
    } else {
      const read = readDigits(at) ?? readWords(at);
      if (!read) return null;
      ({ value, at } = read);
      if (/^t?ak$/.test(next(at))) at++; // "20ak"
    }
    if (value === null) return { value, at };

    if (THOUSAND.test(tokens[at]?.text ?? '')) {
      value *= 1000;
      at++;
      const skip = AND.test(next(at)) ? 1 : 0;
      const rest = next(at + skip) ? (readWords(at + skip) ?? readDigits(at + skip)) : null;
      if (rest?.value && rest.value < 100_000) {
        value += rest.value;
        at = rest.at;
      }
    }
    if (FENING.test(next(at)) && value % 100 === 0) return { value: value / 100, at: at + 1 };
    if (UNIT.test(tokens[at]?.text ?? '')) at++;

    // "5 i po", "marka i po". But in "5 i po 2" the "po" means "each".
    const half = next(at) === 'ipo' ? 1 : AND.test(next(at)) && /^(po|pola?|half)$/.test(next(at + 1)) ? 2 : 0;
    if (half > 0 && !isNumber(next(at + half))) {
      value += 50;
      at += half;
      if (UNIT.test(next(at))) at++;
      return { value, at };
    }
    // "2 marke i 50 feninga"
    const skip = AND.test(next(at)) ? 1 : 0;
    const small = next(at + skip) ? (readDigits(at + skip) ?? readWords(at + skip)) : null;
    if (small?.value && small.value < 10_000 && small.value % 100 === 0 && FENING.test(next(small.at))) {
      return { value: value + small.value / 100, at: small.at + 1 };
    }
    return { value, at };
  }

  const found: (FoundNumber & { from: number; to: number })[] = [];
  for (let at = 0; at < tokens.length; ) {
    const read = readOne(at);
    if (!read) {
      at++;
      continue;
    }
    const values = read.value === null ? [] : [read.value];
    const start = tokens[at]!.start;
    const end = tokens[read.at - 1]!.end;
    // "Dva i pedeset" can be 2,50, but also two numbers. Every reading is allowed; none is invented.
    const last = found.at(-1);
    const small = read.value ?? 0;
    const between = last ? tokens.slice(last.to, at) : [];
    if (
      last?.values.length === 1 &&
      last.values[0]! % 100 === 0 &&
      tokens[at]!.joined &&
      between.every(({ text: word, joined }) => joined && AND.test(word)) &&
      small >= 1000 &&
      small < 10_000 &&
      small % 100 === 0
    ) {
      last.values.push(small, last.values[0]! + small / 100);
      last.end = end;
      last.to = read.at;
    } else {
      found.push({ start, end, values, from: at, to: read.at });
    }
    at = read.at;
  }
  return found.map(({ start, end, values }) => ({ start, end, values }));
}

/** Why an amount can't be accepted, or null when the quoted words really say it. */
export function amountProblem(quote: string, amount: string, message: string): string | null {
  const text = simplify(message);
  const wanted = simplify(quote);
  if (wanted === '' || !text.includes(wanted)) {
    return 'amountText is not in the message. Copy it exactly, or use null if no amount was said';
  }
  const numbers = findNumbers(text);
  let problem = 'amountText has no number in it. Quote the amount, or use null if no amount was said';
  for (let start = text.indexOf(wanted); start >= 0; start = text.indexOf(wanted, start + 1)) {
    const end = start + wanted.length;
    const quoted = numbers.filter((number) => number.start < end && number.end > start);
    if (quoted.length === 1 && quoted[0]!.values.includes(parseAmount(amount) ?? -1)) return null;
    if (quoted.length === 1) problem = 'amount is not the number that amountText says in the message';
    if (quoted.length > 1) problem = 'amountText has more than one number. Quote only the amount';
  }
  return problem;
}
