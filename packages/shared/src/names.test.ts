import { describe, expect, it } from 'vitest';
import { cleanName, groupByName, nameKey } from './names.js';

describe('cleanName', () => {
  it.each([
    ['kafa', 'Kafa'],
    ['  hljeb   i mlijeko ', 'Hljeb i mlijeko'],
    ['čaj', 'Čaj'],
    ['šestica za put', 'Šestica za put'],
    ['jučer kafa s Emirom 3 KM', 'Kafa s Emirom'],
    ['u petak večera 45,50 KM', 'Večera'],
    ['platila sam čišćenje tepiha 40 maraka', 'Čišćenje tepiha'],
    ['3 piva po 4 KM', '3 piva'],
    ['ručak 12 eura', 'Ručak'],
    ['iPhone 17', 'iPhone 17'],
    ['Zimske gume', 'Zimske gume'],
    ['namirnice za cijelu sedmicu, i nešto slatko za djecu', 'Namirnice za cijelu sedmicu'],
    ['poklon za rođendan od moje najbolje prijateljice iz škole', 'Poklon za rođendan od moje'],
    ['popravka auta jer je opet stao na putu kući', 'Popravka auta'],
    ['danas', 'Danas'],
    ['5 KM', '5 KM'],
    ['Markica za bus', 'Markica za bus'],
  ])('%s -> %s', (item, name) => expect(cleanName(item)).toBe(name));

  it('is never empty and never long, whatever was typed', () => {
    for (const item of ['.', '3', '!!!', 'x'.repeat(120), `${'a '.repeat(59)}a`, '€', 'po 3 KM', '(sve)', ', kafa', 'i i i i i i i i i i i i i i i i i i i i i']) {
      expect(cleanName(item).length).toBeGreaterThan(0);
      expect(cleanName(item).length).toBeLessThanOrEqual(34);
    }
  });
});

describe('the same thing under one name', () => {
  it('joins forms of a word, capital letters, missing marks and quantities', () => {
    expect(new Set(['kafa', 'Kafu', 'dvije kafe', '2 kafe', 'jučer kafa 2 KM'].map(nameKey)).size).toBe(1);
    expect(nameKey('caj')).toBe(nameKey('Čaja'));
    expect(nameKey('kafa')).not.toBe(nameKey('kafa i kolač'));
    expect(nameKey('pizza')).not.toBe(nameKey('pivo'));
  });

  it('adds up exactly and takes the most frequent name', () => {
    const list = [['dvije kafe', 400], ['kafa', 200], ['namirnice', 5555], ['Kafa', 250]].map(([item, amount]) => ({ item: item as string, amount: amount as number }));
    const groups = groupByName(list);
    expect(groups.map(({ name, count, amount }) => [name, count, amount])).toEqual([['Namirnice', 1, 5555], ['Kafa', 3, 850]]);
    expect(groups.flatMap(({ expenses }) => expenses)).toHaveLength(list.length);
  });
});
