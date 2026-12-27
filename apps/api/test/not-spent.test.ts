import { describe, expect, it } from 'vitest';
import { autoSaveBlockers } from '../src/ai/auto-save.js';
import { mayNotBeSpent } from '../src/ai/money-words.js';
import { isFoodShop } from '../src/ai/shops.js';
import { toSuggestions } from '../src/ai/suggest.js';
import { readTextAnswer } from '../src/ai/text-answer.js';
import { said } from './setup/claude.js';

// Money that was received, lent or handed over isn't an expense. Claude says so, and a list of words checks it again.

const TODAY = '2026-12-24';
function read(text: string, ...expenses: ReturnType<typeof said>[]) {
  const answer = readTextAnswer(JSON.stringify({ expenses }), text);
  if (!answer.expenses) throw new Error('wrong shape');
  return answer;
}
const row = (item: string, amount: string, money: 'spent' | 'received' | 'unclear') =>
  said({ item, amountText: amount, amount, currency: 'not_said', money });

describe('received money', () => {
  const answer = read('stigla plata 1500, kafa 3', row('plata', '1500', 'received'), row('kafa', '3', 'spent'));

  it('is never an expense, and is only named', () => {
    const { expenses, received, unusedNumbers } = toSuggestions(answer, TODAY);
    expect(expenses.map(({ item }) => item)).toEqual(['kafa']);
    expect(received).toEqual([{ item: 'plata', amount: 150_000, currency: 'BAM' }]);
    expect(unusedNumbers).toEqual([]); // its amount is explained
  });

  it('opens the preview, so that the user sees it', () => {
    expect(autoSaveBlockers('stigla plata 1500, kafa 3', answer, { corrected: false, today: TODAY })).toEqual(['money']);
  });

  it('without an amount does not make Claude look again', () => {
    const { problems } = read('stigla plata u 10 sati, kafa 3', said({ item: 'plata', amountText: null, amount: null, currency: 'not_said', money: 'received' }), row('kafa', '3', 'spent'));
    expect(problems).toEqual([]);
  });
});

it('unclear money stays in the preview, marked, and is never saved without it', () => {
  const answer = read('Mirzi 50', row('Mirza', '50', 'unclear'));
  expect(toSuggestions(answer, TODAY).expenses).toMatchObject([{ item: 'Mirza', amount: 5000, maybeNotSpent: true }]);
  expect(autoSaveBlockers('Mirzi 50', answer, { corrected: false, today: TODAY })).toEqual(['money']);
});

it('the words open the preview also when Claude is sure', () => {
  const text = 'dala 8 za sok';
  expect(autoSaveBlockers(text, read(text, row('sok', '8', 'spent')), { corrected: false, today: TODAY })).toEqual(['money']);
});

describe('the list of words', () => {
  it.each([
    'Vratio mi 20', 'vratila sam dug', 'vraćam 30', 'povrat za majicu', 'dobio 50', 'Dobila sam poklon bon', 'dobijem 10', 'posudio Adi 5', 'posuđujem',
    'pozajmila 100', 'dao 5 za kafu', 'dala sam', 'dali smo 20', 'prodao bicikl 200', 'primila platu', 'dug 40', 'častio Haris', 'got 20 back', 'lent him 5',
  ])('has %j', (text) => expect(mayNotBeSpent(text)).toBe(true));

  // Ordinary words that only look like them.
  it.each([
    'kafa 3', 'dan 5', 'danas gorivo 60', 'dalje karta 4', 'vrata 200', 'dobar ručak 12', 'dobra pizza 14', 'dugme 2', 'primjer', 'posuda 15', 'posuđe 40', 'daska 30', 'primorski med 12',
  ])('does not have %j', (text) => expect(mayNotBeSpent(text)).toBe(false));

  it('has "duga" too, which can also be a long shirt: that costs one tap', () => expect(mayNotBeSpent('duga majica 20')).toBe(true));
});

describe('shops that sell food', () => {
  it.each(['Bingo', 'bingu', 'u Konzumu', 'MERCATOR', 'merkator'])('knows %j', (item) => expect(isFoodShop(item)).toBe(true));
  it.each(['cigare u Bingu', 'bingo listić', 'Zara', ''])('leaves %j to Claude', (item) => expect(isFoodShop(item)).toBe(false));

  it('makes them Hrana, whatever Claude says', () => {
    const answer = read('bingo 12', said({ item: 'bingo', amountText: '12', amount: '12', currency: 'not_said', category: 'entertainment' }));
    expect(toSuggestions(answer, TODAY).expenses).toMatchObject([{ item: 'bingo', category: 'food' }]);
  });
});
