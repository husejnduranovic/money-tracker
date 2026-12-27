import { describe, expect, it } from 'vitest';
import { amountProblem, findNumbers, simplify } from '../src/ai/numbers.js';

const values = (text: string) => findNumbers(simplify(text)).map((number) => number.values);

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
    ['twenty five', 2500], ['two hundred', 20_000],
  ])('%s', (text, value) => {
    expect(values(`kafa ${text}`)).toEqual([[value]]);
    expect(values(`${text} za rucak`)).toEqual([[value]]);
  });

  it.each<[string, number[][]]>([
    ['3 piva po 4', [[300], [400]]],
    ['4 pive po 3,5 i ćevapi 11', [[400], [350], [1100]]],
    ['kafa 5 i po 2 soka', [[500], [200]]], // "each", not a half
    ['kafa 3,gorivo 60', [[300], [6000]]],
    ['kafa tri, pet jaja', [[300], [500]]],
    ['kafa dvadeset\npet jaja', [[2000], [500]]],
    ['kafa dva i pedeset', [[200, 5000, 250]]], // not certain, so every reading is allowed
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
  ])('in %j, quote %j as %s is accepted', (message, quote, amount) => {
    expect(amountProblem(quote, amount, message)).toBeNull();
  });
});
