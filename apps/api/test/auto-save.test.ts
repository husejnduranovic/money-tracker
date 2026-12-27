import { describe, expect, it } from 'vitest';
import { autoSaveBlockers } from '../src/ai/auto-save.js';
import { readTextAnswer } from '../src/ai/text-answer.js';
import { said } from './setup/claude.js';

// Auto-save is off in the app. These tests are for the check that the evals use.

type Row = [item: string, amountText: string | null, amount?: string | null, change?: Parameters<typeof said>[0]];
function blockers(text: string, list: Row[], corrected = false) {
  const expenses = list.map(([item, amountText, amount = amountText, change = {}]) =>
    said({ item, amountText, amount, currency: 'not_said', ...change }),
  );
  const answer = readTextAnswer(JSON.stringify({ expenses }), text);
  if (!answer.expenses) throw new Error('wrong shape');
  return autoSaveBlockers(text, answer, { corrected, today: '2026-12-24' });
}
const each = (quantity: string) => ({ priceFor: 'one', quantity }) as const;
const daysAgo = (count: number) => ({ day: { said: 'days_ago', count } }) as const;
const on = (day: number, month: number) => ({ day: { said: 'date', day, month } }) as const;

describe('may be saved without a preview', () => {
  it.each<[string, Row[]]>([
    ['kafa 3 KM, gorivo 60', [['kafa', '3 KM', '3'], ['gorivo', '60']]],
    ['Kafa tri marke gorivo šezdeset', [['kafa', 'tri marke', '3'], ['gorivo', 'šezdeset', '60']]],
    ['kafa 3, sok 3', [['kafa', '3'], ['sok', '3']]],
    ['dvije kafe 4', [['dvije kafe', '4']]],
    ['2 kafe 4', [['kafa', '4', '4', { quantity: '2' }]]],
    ['1 kafa 3', [['kafa', '3']]],
    ['kupio sam 2 kafe 4 i 1 sok 3', [['2 kafe', '4'], ['sok', '3']]],
    ['1 kg jabuka 3', [['jabuke', '3']]],
    ['mlijeko 1 l 2,50', [['mlijeko', '2,50', '2.50']]],
    ['3 piva po 4', [['3 piva', '4', '4', each('3')]]],
    ['3 piva po 4, sok 3', [['3 piva', '4', '4', each('3')], ['sok', '3']]],
    ['jučer kafa 3', [['kafa', '3', '3', { day: { said: 'yesterday' } }]]],
    ['prije 3 dana gorivo 60, danas sok 3', [['gorivo', '60', '60', daysAgo(3)], ['sok', '3', '3', { day: { said: 'today' } }]]],
    ['15.12. kafa 3', [['kafa', '3', '3', on(15, 12)]]],
    ['12. decembra kafa 3', [['kafa', '3', '3', on(12, 12)]]],
    ['A4 papir 8', [['A4 papir', '8']]],
    ['cipele 300', [['cipele', '300']]],
    ['ručak 15 eura', [['ručak', '15 eura', '15', { currency: 'eur' }]]],
  ])('%j', (text, list) => {
    expect(blockers(text, list)).toEqual([]);
  });
});

describe('opens the preview', () => {
  it.each<[string, Row[], string]>([
    // One text, two meanings
    ['kafa dvije marke dvadeset', [['kafa', 'dvije marke dvadeset', '2.20']], 'ambiguous'],
    ['ručak dvadeset i jedan', [['ručak', 'dvadeset i jedan', '21']], 'ambiguous'],
    // Prices
    ['kafa', [['kafa', null]], 'amount'],
    ['kafa 3 dolara', [['kafa', '3 dolara', '3', { currency: 'other' }]], 'amount'],
    ['cipele 300,01', [['cipele', '300,01', '300.01']], 'limit'],
    ['patike 154 eura', [['patike', '154 eura', '154', { currency: 'eur' }]], 'limit'], // 301,20 KM
    ['kafa i sok po 3', [['kafa', '3'], ['sok', '3']], 'shared'],
    ['kafa i sok po 3', [['kafa i sok', '3']], 'shared'], // it is 6
    ['dvije kafe 4', [['dvije kafe', '4', '4', each('2')]], 'shared'], // it is 4, not 8
    ['kafa 3, sok isto', [['kafa', '3'], ['sok', '3']], 'shared'],
    // Days
    ['prošle sedmice kafa 3', [['kafa', '3', '3', { day: { said: 'unclear' } }]], 'date'],
    ['jučer kafa 3', [['kafa', '3']], 'date'],
    ['kafa 3', [['kafa', '3', '3', { day: { said: 'yesterday' } }]], 'date'],
    // An expense is missing, and its number is left
    ['kafa 3, gorivo 60', [['kafa', '3']], 'number'],
    ['kafa 3 u 10 sati', [['kafa', '3']], 'number'],
    // The known problems from the review
    ['prije 3 dana gorivo 60, sok 3 danas', [['gorivo', '60', '60', daysAgo(3)]], 'number'],
    ['prije 2 dana gorivo 60, kafa 2 dan prije', [['gorivo', '60', '60', daysAgo(2)]], 'number'],
    ['gorivo 60, kafa 2.10.', [['gorivo', '60']], 'number'],
    ['3.5. gorivo 60, kafa 3.5', [['gorivo', '60', '60', on(3, 5)]], 'number'],
    ['sok jedan gorivo šezdeset', [['gorivo', 'šezdeset', '60']], 'number'],
    ['par čarapa 10, sok 2', [['čarape', '10', '10', { quantity: '2' }]], 'number'],
    ['oba piva 8, sok 2', [['2 piva', '8']], 'number'],
    ['kafa 3, sok 3', [['kafa 3', '3']], 'ambiguous'],
    ['kafa i sok po 3, burek 3', [['kafa', '3'], ['sok', '3']], 'shared'],
    ['kafa i kisela 3 svaki petak', [['kafa', '3'], ['kisela', '3']], 'shared'],
    ['3 piva 12, sok 3', [['3 piva', '12']], 'number'],
  ])('%j', (text, list, reason) => {
    expect(blockers(text, list)).toContain(reason);
  });

  it('when the first answer had to be corrected', () => {
    expect(blockers('kafa 3', [['kafa', '3']], true)).toEqual(['corrected']);
  });
});
