import { describe, expect, it } from 'vitest';
import { joinAnswers, readTextAnswer } from '../src/ai/text-answer.js';
import { said } from './setup/claude.js';

const read = (expenses: object[], message: string) =>
  readTextAnswer(JSON.stringify({ expenses }), message);
/** With the currency that is in the quote, because that is checked too. */
const amount = (amountText: string | null, value: string | null) =>
  said({ amountText, amount: value, currency: /eur|€/.test(amountText ?? '') ? 'eur' : 'not_said' });

describe('an amount must really be in the message', () => {
  it.each([
    ['kafa 3 KM', '3 KM', '3'],
    ['kafa 3,50', '3,50', '3.50'],
    ['kafa 3,50km i sok 2', '3,50km', '3.5'],
    ['Kafa DVIJE  marke', 'dvije marke', '2'],
    ['pet i po za rucak', 'pet i po', '5.50'],
    ['kafa 5 i po', '5 i po', '5.50'],
    ['cipele 1.200', '1.200', '1200'],
    ['rucak petnaest eura', 'Petnaest eura', '15'],
    ['kafa 3,gorivo 60', '3', '3'],
    ['kafa 3.', '3', '3'],
    ['žvake 80 feninga', '80 feninga', '0.80'],
    ['kafa €2', '€2', '2'],
  ])('%j with %j is accepted', (message, quote, value) => {
    expect(read([amount(quote, value)], message).problems).toEqual([]);
  });

  it.each([
    ['kupio sam hljeb', '2 KM', '2'], // invented
    ['gorivo 60', '6', '6'], // part of another number
    ['kafa 3,50', '3', '3'],
    ['kafa 3,50', '50', '50'],
    ['gorivo 60', '60', '6'], // a different number than quoted
    ['cipele 1.200', '1.200', '1.20'],
    ['kafa 3', '', '3'],
    ['kafa 3', null, '3'],
    ['kafa 3', '3', null],
  ])('%j with %j as %j is refused', (message, quote, value) => {
    expect(read([amount(quote, value)], message).problems).toHaveLength(1);
  });

  it('no amount is fine', () => {
    expect(read([amount(null, null)], 'kupio sam hljeb').problems).toEqual([]);
  });
});

describe('the number of pieces must be in the message', () => {
  const pieces = (amountText: string, value: string, quantity: string) =>
    said({ amountText, amount: value, quantity, priceFor: 'one', currency: 'not_said' });

  it.each([
    ['3 piva po 4', '4', '4', '3'],
    ['tri kafe po 3', '3', '3', '3'],
    ['dva kila jabuka po 2,40', '2,40', '2.40', '2'],
    ['1,5 kg mesa po 14', '14', '14', '1.5'],
    ['kilo i po mesa po 14', '14', '14', '1.5'],
    ['dvije kile i po mesa po 14', '14', '14', '2.5'],
    ['pola kile sira po 16', '16', '16', '0.5'],
    ['0,350 kg sira po 16', '16', '16', '0.35'],
    ['tuce jaja po 0,40', '0,40', '0.40', '12'],
    ['kafa po 3', '3', '3', '1'],
  ])('%j with %j as %s, %s pieces, is accepted', (message, quote, value, quantity) => {
    expect(read([pieces(quote, value, quantity)], message).problems).toEqual([]);
  });

  it.each([
    ['kafa 3', '3', '3', '9'],
    ['kafa 3', '3', '3', '3'], // the only 3 is the price
    ['par cipela 80', '80', '80', '2'],
    ['3 piva po 4', '4', '4', '4'],
    ['3 piva po 4', '4', '4', '2.5'],
    ['2 jogurta po 5 i po', '5 i po', '5.50', '2.5'], // the half belongs to the price
    ['žvake pola marke', 'pola marke', '0.50', '0.5'],
  ])('%j with %j as %s, %s pieces, is refused', (message, quote, value, quantity) => {
    expect(read([pieces(quote, value, quantity)], message).problems).toHaveLength(1);
  });
});

describe('the currency must be the one in the message', () => {
  it.each([
    ['kafa 3 KM', '3', 'km'],
    ['kafa 3 KM', '3', 'not_said'], // the same as KM
    ['kafa 3', '3', 'not_said'],
    ['kafa 3', '3', 'km'],
    ['kafa €3', '3', 'eur'],
    ['kafa 3e', '3', 'eur'],
    ['u eurima: kafa 3, sok 4', '3', 'eur'],
    ['sok 2 eura, kafa 3', '3', 'not_said'],
    ['majica 3 dolara', '3', 'other'],
    ['majica 3 jena', '3', 'other'], // not in our list
  ] as const)('%j with %j as %s is accepted', (message, amountText, currency) => {
    expect(read([said({ amountText, currency })], message).problems).toEqual([]);
  });

  it.each([
    ['kafa 3 KM', '3', 'eur'],
    ['kafa 3', '3', 'eur'],
    ['kafa 3 eura', '3', 'not_said'],
    ['kafa 3 eura', '3', 'km'],
    ['majica 3 dolara', '3', 'not_said'],
    ['majica $3', '3', 'km'],
    ['sok 2 eura kafa 3 KM', '3', 'eur'],
  ] as const)('%j with %j as %s is refused', (message, amountText, currency) => {
    expect(read([said({ amountText, currency })], message).problems).toHaveLength(1);
  });
});

describe('one price is used once', () => {
  const two = (first: string, second: string) => [first, second].map((quote) => amount(quote, '3'));

  it.each([
    ['kafa i kisela 3', '3', '3'],
    ['kafa i kisela 3 KM', '3', '3 KM'],
  ])('%j as two expenses is refused', (message, first, second) => {
    expect(read(two(first, second), message).problems).toHaveLength(1);
  });

  it.each([
    ['3 piva po 4, burek i jogurt 3'], // this "po" belongs to another price
    ['išao po hljeb i mlijeko 3'],
    ['kafa i kisela 3 i po piva'],
  ])('%j as two expenses is refused, whatever "po" means elsewhere', (message) => {
    const quote = message.includes('3 i po') ? '3 i po' : '3';
    const value = message.includes('3 i po') ? '3.50' : '3';
    const expense = said({ amountText: quote, amount: value, currency: 'not_said' });
    const places = message.startsWith('3 piva') ? 3 : 2; // here the 3 is also written before "piva"
    expect(read(Array.from({ length: places }, () => expense), message).problems).toHaveLength(1);
  });

  it('is also refused when the model calls it the price of one', () => {
    const both = [said({ amountText: '3', currency: 'not_said' }), said({ amountText: '3', currency: 'not_said', priceFor: 'one' })];
    expect(read(both, 'kafa i kisela 3').problems).toHaveLength(1);
  });

  it.each(['kafa 3, sok 3', 'kafa i sok po 3', 'kafa i sok 3 KM svaki', 'kafa 3, sok isto'])('%j as two expenses is accepted', (message) => {
    expect(read(two('3', '3'), message).problems).toEqual([]);
  });
});

describe('an amount we cannot confirm', () => {
  const empty = { amount: null, amountText: null, unconfirmed: true };

  it('is left empty, and the other expenses stay as they are', () => {
    const { expenses } = read([amount('3', '3'), amount('60', '600'), amount('5', '5')], 'kafa 3, gorivo 60, sok 5');
    expect(expenses).toMatchObject([{ amount: '3' }, empty, { amount: '5' }]);
    expect(expenses?.[0]).not.toHaveProperty('unconfirmed');
  });

  it('is also empty when the number of pieces was invented', () => {
    const { expenses } = read([said({ priceFor: 'one', quantity: '9' })], 'kafa 3 KM');
    expect(expenses).toMatchObject([{ ...empty, quantity: '1' }]);
  });

  it('gets the currency that is written in the message', () => {
    expect(read([said({ amountText: '3', currency: 'km' })], 'kafa 3 eura').expenses).toMatchObject([
      { ...empty, currency: 'eur' },
    ]);
  });

  it.each([
    ['kafa 3 KM', 'eur', 'not_said'],
    ['majica 300 dinara', 'eur', 'other'],
    ['kafa 3 eura', 'eur', 'eur'],
    ['majica 30 jena', 'other', 'other'],
  ] as const)('in %j, reported as %s, keeps the currency %s', (message, currency, expected) => {
    expect(read([said({ amountText: '9', amount: '9', currency })], message).expenses).toMatchObject([
      { ...empty, currency: expected },
    ]);
  });

  it('is empty in both expenses that use one price', () => {
    expect(read([amount('3', '3'), amount('3', '3'), amount('5', '5')], 'kafa i kisela 3, sok 5').expenses).toMatchObject([
      empty, empty, { amount: '5' },
    ]);
  });
});

describe('an amount the model left out', () => {
  const none = (change = {}) => said({ amount: null, amountText: null, currency: 'not_said', ...change });

  it('is asked for once when the message has a number that is not used', () => {
    const { expenses, problems } = read([none(), amount('3', '3')], 'kafa 2 i sok 3');
    expect(problems).toHaveLength(1);
    expect(expenses?.[0]).not.toHaveProperty('unconfirmed'); // if it stays like this, it is just missing
  });

  it.each([
    ['kupio sam hljeb', none({ item: 'hljeb' })],
    ['3 čokolade', none({ item: '3 čokolade' })],
    ['tri čokolade', none({ item: 'čokolade', quantity: '3' })],
    ['prije 3 dana hljeb', none({ item: 'hljeb', day: { said: 'days_ago', count: 3 } })],
    ['15.12. hljeb', none({ item: 'hljeb', day: { said: 'date', day: 15, month: 12 } })],
    ['iPhone 15', none({ item: 'iPhone 15' })],
  ])('is not asked for in %j', (message, expense) => {
    expect(read([expense], message).problems).toEqual([]);
  });
});

it.each([
  ['prošle sedmice kafa 3', 'weeks_ago', 'unclear'],
  ['prije sedmicu dana kafa 3', 'weeks_ago', 'weeks_ago'],
  ['kafa 3, dva dana nazad', 'days_ago', 'days_ago'],
  ['coffee 3 two weeks ago', 'weeks_ago', 'weeks_ago'],
] as const)('the day in %j, reported as %s, is %s', (message, reported, expected) => {
  const { expenses, problems } = read([said({ amountText: '3', currency: 'not_said', day: { said: reported, count: 1 } })], message);
  expect([expenses?.[0]?.day.said, problems]).toEqual([expected, []]);
});

describe('joining the first answer with the corrected one', () => {
  const text = 'kafa 3, gorivo 60, sok 5';
  const row = (item: string, value: string | null) => said({ item, amountText: value, amount: value, currency: 'not_said' });
  const join = (first: object[], second: object[], message = text) => {
    const [one, two] = [read(first, message), read(second, message)];
    const joined = joinAnswers({ ...one, expenses: one.expenses! }, { ...two, expenses: two.expenses! }, message);
    return joined.map(({ item, amount: value }) => [item, value]);
  };
  const wrong = [row('kafa', '3'), said({ item: 'gorivo', amountText: '60', amount: '600' }), row('sok', '5')];
  const right = [['kafa', '3'], ['gorivo', '60'], ['sok', '5']];

  it('uses a whole corrected list', () => {
    expect(join(wrong, [row('kafa', '3'), row('gorivo', '60'), row('sok', '5')])).toEqual(right);
  });

  it('keeps the others when only the corrected part comes back', () => {
    expect(join(wrong, [row('Gorivo', '60')]).map(([, value]) => value)).toEqual(['3', '60', '5']);
    expect(join(wrong, [])).toEqual([['kafa', '3'], ['gorivo', null], ['sok', '5']]);
  });

  it('keeps an amount that was confirmed once, also when the correction breaks it', () => {
    expect(join(wrong, [row('kafa', '9'), row('gorivo', '60'), row('sok', null)])).toEqual(right);
  });

  it('accepts fewer expenses when one price was used twice', () => {
    expect(join([row('kafa', '3'), row('kisela', '3')], [row('kafa i kisela', '3')], 'kafa i kisela 3')).toEqual([
      ['kafa i kisela', '3'],
    ]);
  });
});

it('a long list of the same price is checked quickly', () => {
  const message = 'kafa 3 '.repeat(142).trim();
  const start = performance.now();
  read(Array.from({ length: 50 }, () => amount('3', '3')), message);
  expect(performance.now() - start).toBeLessThan(300);
});

describe('the shape is checked again on our side', () => {
  it('ignores capital letters in fixed values, and keeps them everywhere else', () => {
    const odd = { ...said({ item: 'Kafa' }), category: 'Drinks', currency: 'KM', priceFor: 'Total', day: { ...said().day, said: 'Not_Said' } };
    expect(read([odd], 'Kafa 3 KM').expenses).toEqual([said({ item: 'Kafa' })]);
  });

  it.each([
    ['an unknown category', { ...said(), category: 'rent' }],
    ['a negative amount', { ...said(), amount: '-3' }],
    ['a decimal comma', { ...said(), amount: '3,5' }],
    ['three decimals', { ...said(), amount: '3.555' }],
    ['an extra field', { ...said(), spaceId: 'x' }],
    ['a missing field', { ...said(), day: undefined }],
    ['days ago without a number', said({ day: { said: 'days_ago' } })],
    ['a date without a day', said({ day: { said: 'date', month: 3 } })],
  ])('refuses %s', (_name, expense) => {
    expect(read([expense], 'kafa 3 KM').problems).not.toEqual([]);
  });

  it('refuses text that is not JSON, and more rows than can be saved', () => {
    expect(readTextAnswer('Evo troškova:', 'kafa').problems).not.toEqual([]);
    expect(read(Array.from({ length: 51 }, () => said()), 'kafa 3 KM').problems).not.toEqual([]);
  });

  it('accepts an empty list', () => {
    expect(read([], 'danas nisam ništa kupio').expenses).toEqual([]);
  });
});
