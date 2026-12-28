import { firstSuggestions, type Cut, type ReadySavings } from '@money-tracker/shared';
import { describe, expect, it } from 'vitest';
import { demoExpenses, demoSpaces, inSpace, savingsOf } from '@/features/demo/data';
import { cutName, shortKm } from '@/text/bs';
import { ownAdvice } from './own-advice';

const cut = (change: Partial<Cut>): Cut => ({ id: 'x', kind: 'habit', category: 'drinks', name: 'Kafa', amount: 7800, times: 9, usual: null, isRest: false, max: 9, suggested: 4, ...change });

describe('"Naš savjet" without AI', () => {
  it('says how it is now, what to do and why, with a period beside every amount', () => {
    const suggestions = firstSuggestions([cut({})], null);
    expect(ownAdvice(suggestions, null)).toEqual({
      noticed: 'Izdvaja se jedna navika: Kafa, 9 puta sedmično. To je 78 KM mjesečno.',
      start: 'Kreni od toga. Spusti na 5 puta sedmično i uštediš 34,66 KM mjesečno.',
      why: 'Često se ponavlja, pa se i mala promjena brzo vidi.',
    });
    expect(ownAdvice(suggestions, 3000)!.why).toBe('Samo to je dovoljno za cilj od 30 KM mjesečno.');
    expect(ownAdvice(suggestions, 3467)!.why).not.toContain('cilj');
  });

  it('begins with a subscription only when there is nothing else', () => {
    const netflix = cut({ id: 'n', kind: 'subscription', name: 'Netflix', times: null, amount: 9000, max: 1, suggested: 1 });
    expect(ownAdvice(firstSuggestions([netflix, cut({})], null), null)!.noticed).toContain('Kafa');
    expect(ownAdvice(firstSuggestions([netflix], null), null)!.start).toBe('Provjeri koristiš li to. Ako ne, otkaži i uštediš 90 KM mjesečno.');
    expect(ownAdvice([], 5000)).toBeNull();
  });

  it.each(demoSpaces.map(({ id }) => id))('speaks about one of the suggestions on the page, in %s', (space) => {
    for (const goal of [null, 5000, 15_000]) {
      const suggestions = firstSuggestions((savingsOf(inSpace(demoExpenses, space), goal).facts as ReadySavings).cuts, goal);
      const words = ownAdvice(suggestions, goal)!;
      const one = suggestions.find((each) => words.noticed.includes(`${cutName(each.cut)},`))!;
      expect(words.noticed).toContain(shortKm(one.cut.amount));
      expect(words.start).toContain(`uštediš ${shortKm(one.saving)} mjesečno`);
    }
  });
});
