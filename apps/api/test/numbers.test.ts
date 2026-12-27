import { readFileSync } from 'node:fs';
import { parseAmount } from '@money-tracker/shared';
import { describe, expect, it } from 'vitest';
import { findAmount, readMessage } from '../src/ai/numbers.js';

const amountProblem = (quote: string, amount: string, message: string) => findAmount(quote, amount, readMessage(message)).problem;
const values = (text: string) => readMessage(text).numbers.map((number) => number.values);

describe('reads amounts the way people write them', () => {
  it.each<[string, number]>([
    ['60', 6000], ['12,5', 1250], ['12.50 KM', 1250], ['3,50km', 350], ['€2', 200], ['15 eura', 1500],
    ['1.200', 120_000], ['1 200', 120_000], ['1 200,50', 120_050], ['20ak', 2000], ['30-ak', 3000],
    ['5 i po', 550], ['5 ipo', 550], ['5 maraka i po', 550], ['pet i po', 550], ['dvanes i po', 1250], ['marka i po', 150],
    ['pola marke', 50], ['pola KM', 50], ['80 feninga', 80], ['2 marke i 50 feninga', 250], ['2 KM 50 feninga', 250],
    ['dvije marke', 200], ['marku', 100], ['petnaest', 1500], ['šesnaest', 1600], ['Četrnaest eura', 1400],
    ['dvadeset pet', 2500], ['dvadeset i pet', 2500], ['dvadesetpet', 2500], ['pedesetak', 5000], ['devedeset devet', 9900],
    ['sto', 10_000], ['sto dvadeset i pet', 12_500], ['dvjesto', 20_000], ['dvije stotine', 20_000], ['petsto pedeset', 55_000],
    ['hiljadu', 100_000], ['hiljadu i dvjesto', 120_000], ['dvije hiljade', 200_000], ['2,5 hiljade', 250_000], ['2 hiljade i 300', 230_000], ['3 soma', 300_000],
    ['twenty five', 2500], ['two hundred', 20_000], ['a hundred', 10_000],
    ['hiljadu i po', 150_000], ['hiljadu ipo', 150_000], ['hiljadu i po maraka', 150_000], ['dvije hiljade i po', 250_000],
    ['som i po', 150_000], ['2 soma i po', 250_000], ['stotinu i po', 15_000], ['dvije stotine i po', 25_000],
    ['hiljadu i dvjesto i po', 120_050], ['pola hiljade', 50_000], ['1000 i po', 100_050],
    ['dvije i po hiljade', 250_000], ['2 i po hiljade KM', 250_000], ['pet i po soma', 550_000],
    ['stotinjak', 10_000], ['četristo', 40_000], ['iljadu', 100_000], ['2 hilj', 200_000], ['cetrespet', 4500],
    ['dvaipo', 250], ['petipo', 550], ['stotku', 10_000], ['pedeseticu', 5000],
  ])('%s', (text, value) => {
    expect(values(`kafa ${text}`)).toEqual([[value]]);
    expect(values(`${text} za rucak`)).toEqual([[value]]);
  });

  it.each<[string, number[][]]>([
    ['3 piva po 4', [[300], [400]]],
    ['4 pive po 3,5 i ćevapi 11', [[400], [350], [1100]]],
    ['burek 5 i po 2 jogurta 3', [[500, 550], [200], [300]]], // "each", or a half
    ['hljeb 5 i pola kile sira', [[500, 550]]],
    ['patike sto i po', [[15_000, 10_050]]],
    ['auto 1,5k', [[150, 150_000]]],
    ['mlijeko 2 500 ml', [[200], [50_000]]],
    ['kafa 2, hiljadu cigli', [[200], [100_000]]],
    ['kafa 3,gorivo 60', [[300], [6000]]],
    ['kafa tri, pet jaja', [[300], [500]]],
    ['kafa dvadeset\npet jaja', [[2000], [500]]],
    ['kafa dva i pedeset', [[250]]], // or two numbers, see below
    ['u petak kafa', []],
    ['petoro djece', []],
    ['24.12.2026', [[]]],
    ['1,234', [[]]], // not clear, as in the form
  ])('%j', (text, expected) => {
    expect(values(text)).toEqual(expected);
  });
});

describe('an amount from the model', () => {
  // The first ten passed the first version of this check.
  it.each([
    ['kupio sam hljeb', 'hljeb', '2'],
    ['kafa 3 KM', 'kafa', '9'],
    ['kafa 3 KM', 'kafa 3 KM', '300'],
    ['3 piva po 4', '3 piva po 4', '12'],
    ['kafa 5 i po', '5 i po', '55.50'],
    ['kafa dvije marke', 'dvije marke', '200'],
    ['kafa 80 feninga', '80 feninga', '80'],
    ['u petak kafa', 'pet', '5'],
    ['dvadeset maraka gorivo', 'dva', '2'],
    ['stanarina 1 200', '200', '200'],
    ['3 piva po 4', '4', '12'],
    ['kafa 5 i po', '5', '5'],
    ['gorivo dvadeset pet', 'pet', '5'],
    ['kafa 3, sok 4', '3', '4'],
    ['laptop hiljadu i po', 'hiljadu i po', '1000.50'],
    ['laptop dvije i po hiljade', 'dvije i po', '2.50'],
    ['za 4 120 KM', '120', '20'],
    ['dvadeset i jedan', 'jedan', '20'],
  ])('in %j, quote %j as %s is refused', (message, quote, amount) => {
    expect(amountProblem(quote, amount, message)).not.toBeNull();
  });

  it.each([
    ['kafa 3 KM', 'kafa 3 KM', '3'],
    ['3 piva po 4', '4', '4'],
    ['3 piva po 4', 'po 4', '4.00'],
    ['kafa 3, sok 3', '3', '3'],
    ['Taksi DVADESETAK maraka', 'dvadesetak maraka', '20'],
    ['stanarina 1 200', '1 200', '1200'],
    ['prije 3 dana gorivo 30', '30', '30'],
    // Can be read in more than one way
    ['ručak za 4 120 KM', '120 KM', '120'],
    ['ručak za 4 120 KM', '4 120 KM', '4120'],
    ['patike Air Max 90 250 KM', '250 KM', '250'],
    ['rata 5 350 KM', '350 KM', '350'],
    ['ručak dvadeset i jedan sok tri', 'dvadeset', '20'],
    ['ručak dvadeset i jedan', 'dvadeset i jedan', '21'],
    ['burek 5 i po 2 jogurta 3', '5 i po', '5.50'],
    ['som 12 KM', '12 KM', '12'],
    ['som 12', '12', '12'],
    ['kafa dva i pedeset', 'dva i pedeset', '2.50'],
  ])('in %j, quote %j as %s is accepted', (message, quote, amount) => {
    expect(amountProblem(quote, amount, message)).toBeNull();
  });
});

it('every amount in the eval sentences can be read', () => {
  const file = readFileSync(new URL('../evals/sentences.json', import.meta.url), 'utf8');
  const sentences = JSON.parse(file) as { text: string; expect: { amount: string | null }[] }[];
  const priceOfOne: Record<string, string> = {
    '12 of 3 piva po 4': '4', '14 of sinoć 4 pive po 3,5 i ćevapi 11': '3,5', '4,80 of dva kila jabuka po 2,40': '2,40',
    '3,60 of autobus 1,80 x2': '1,80',
  };
  for (const { text, expect: expenses } of sentences) {
    for (const { amount } of expenses) {
      if (amount === null) continue;
      const wanted = priceOfOne[`${amount} of ${text}`] ?? amount;
      expect(values(text).flat(), text).toContain(parseAmount(wanted));
    }
  }
});
