import { firstSuggestions, savingsSchema, type ReadySavings, type Savings } from '@money-tracker/shared';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { checked, factsForModel, fillIn, hasNoNumbers, hasSameAmounts } from '../src/ai/advice.js';
import { startApp, type TestApp, type TestUser } from './setup/app.js';
import { addCoffees } from './setup/coffees.js';

let test: TestApp;
let user: TestUser;

beforeAll(async () => void (test = await startApp()));
afterAll(() => test.app.close());
beforeEach(async () => void (user = await test.createUser('Ana')));

const fill = (spaceId = user.privateSpaceId, owner = user) => addCoffees(test.prisma, spaceId, owner.id);
const savings = async (from = user, spaceId = user.privateSpaceId) => {
  const { status, body } = await from.get(`/spaces/${spaceId}/savings`);
  expect(status).toBe(200);
  expect(savingsSchema.parse(body)).toEqual(body);
  return body as Savings & { facts: ReadySavings };
};
const setGoal = (goal: number | null, spaceId = user.privateSpaceId, from = user) => from.patch(`/spaces/${spaceId}`, { savingsGoal: goal });

describe('the facts', () => {
  it('start with what is missing, and an own goal', async () => {
    expect(await savings()).toEqual({ goal: null, facts: { status: 'not_enough', days: 0, expenses: 0 }, advice: null, canWrite: false });
    expect((await setGoal(15_000)).status).toBe(200);
    expect((await savings()).goal).toBe(15_000);
    for (const goal of [0, -1, 1.5, '100']) expect((await setGoal(goal as number)).status).toBe(400);
    await setGoal(null);
    expect((await savings()).goal).toBeNull();
  });

  it('come from the expenses of this space only, without health', async () => {
    await fill();
    const other = await test.createUser('Emir');
    await fill(other.privateSpaceId, other);
    const { facts } = await savings();
    expect(facts.cuts).toMatchObject([
      { id: 'kaf sa emirom', kind: 'habit', name: 'Kafa sa Emirom', amount: 8000, times: 9 },
      { id: 'netflix', kind: 'subscription', amount: 1954 },
    ]);
    expect(facts.total).toBe(8000 + 1954 + 12_000);
  });

  it('make the budget for today smaller', async () => {
    await user.patch(`/spaces/${user.privateSpaceId}`, { monthlyBudget: 100_000 });
    const limit = async () => (await user.get(`/spaces/${user.privateSpaceId}/summary`)).body.budget.goal as number;
    expect(await limit()).toBe(0);
    await setGoal(15_000);
    expect(await limit()).toBe(15_000);
  });

  it('are for every member of a group, but only its owner sets the goal', async () => {
    const emir = await test.createUser('Emir');
    const group = await test.createGroupWith(user, emir);
    await fill(group);
    expect((await setGoal(2000, group, emir)).body).toEqual({ error: 'not_allowed' });
    expect((await setGoal(2000, group)).status).toBe(200);
    expect(await savings(emir, group)).toMatchObject({ goal: 2000, facts: { status: 'ready' } });
    expect((await savings()).facts.status).toBe('not_enough'); // the private space knows nothing about it
  });
});

describe('the check of the words', () => {
  it.each([
    'Kafa {SMANJI}, i tako {USTEDIS}.',
    'Kafa manje. Šta ti treba, to ostaje. Par puta skuhaj kod kuće.',
    'Nedjeljom skuhaj kafu kod kuće.',
    'Kupi ono što ti zaista treba, i nešto prosto za posao.',
    'Najmanje truda traži kafa kod kuće.',
    'Jedna ideja je da kafu skuhaš kod kuće.',
    'Uz male promjene u svakodnevnim troškovima {USTEDIS}.',
  ])('accepts: %s', (text) => expect(hasNoNumbers(text)).toBe(true));

  it.each([
    'Ostaje ti 26,66 KM mjesečno.', 'Sa 9 na 6 puta sedmično.', 'Umjesto devet, šest puta sedmično.', 'Kafa ide 9 puta mjesečno.', 'Pet puta.', 'Dvadeset maraka manje.',
    'Dvije marke manje.', 'Upola manje kafe.', 'To je 30% manje.', 'To je trideset posto manje.', 'To je 13,63 €.', 'Pogledaj https://primjer.ba', 'To si odlučio/la sam.',
    'Kupuj jednom sedmično.', 'Шест пута.', 'Ostaje ti pedesetak KM.', 'Ostaje ti stotinjak.', 'Ostaje ti sto KM.', 'Ostaje ti petsto.', 'Ostaje ti par KM.', 'Godišnje je to mnogo.',
    'Kafu pij svaki drugi dan.', 'Kafu pij par puta sedmično.', 'Jedna kafa manje.', 'Popij samo jednu.', 'Preskoči kafu jedan dan.', 'Odloži kafu za pola sata.',
    // Our words already have their period.
    'Tako {USTEDIS} na dan.', 'Svake sedmice {USTEDIS}.', 'Tako dnevno {USTEDIS}.', 'Tako {USTEDIS} godišnje.', 'Svaki mjesec {USTEDIS}.', 'Tako {USTEDIS} mjesečno.',
  ])('refuses: %s', (text) => expect(hasNoNumbers(text)).toBe(false));

  it('puts our words in place of a marker, and knows only its own markers', () => {
    const own = { USTEDIS: 'uštediš 26,66 KM mjesečno', SMANJI: 'sa 9 na 6 puta sedmično' };
    expect(fillIn('Spusti kafu {SMANJI}. {USTEDIS}.', own)).toBe('Spusti kafu sa 9 na 6 puta sedmično. Uštediš 26,66 KM mjesečno.');
    for (const text of ['{IDE}', '{ustedis}', '{USTEDIS} i {USTEDIS}', '{USTEDIS', 'USTEDIS}', '{}', '{toString}', '{{USTEDIS}}']) expect(fillIn(text, own)).toBeNull();
  });

  describe('knows which number belongs where', () => {
    const cut = { isRest: false, usual: null, times: null, name: null };
    const suggestions = [
      { cut: { ...cut, id: 'kaf', kind: 'habit' as const, category: 'drinks' as const, name: 'Kafa', amount: 7800, times: 9, max: 9, suggested: 4 }, less: 4, saving: 3466 },
      { cut: { ...cut, id: 'kategorija shopping', kind: 'category' as const, category: 'shopping' as const, amount: 17_000, usual: 10_000, max: 8, suggested: 7 }, less: 7, saving: 7000 },
      { cut: { ...cut, id: 'netflix', kind: 'subscription' as const, category: 'entertainment' as const, name: 'Netflix', amount: 1954, max: 1, suggested: 1 }, less: 1, saving: 1954 },
    ];
    const facts = factsForModel(suggestions, 5000);
    const good = {
      noticed: { id: '1', text: 'Najviše se ističe kafa. Na nju {IDE}, uz {PUTA}.' },
      start: { id: '1', text: 'Spusti kafu {SMANJI} i {USTEDIS}. Nekad je skuhaj kod kuće.' },
      why: 'To je dobar korak prema cilju {CILJ}.',
    };
    const textsOf = (answer: typeof good, from = facts) => {
      const result = checked(answer, from);
      return 'texts' in result ? result.texts : result.problem;
    };

    it('and writes them itself', () => {
      expect(textsOf(good)).toEqual({
        noticed: 'Najviše se ističe kafa. Na nju ide 78,00 KM mjesečno, uz 9 puta sedmično.',
        start: 'Spusti kafu sa 9 na 5 puta sedmično i uštediš 34,66 KM mjesečno. Nekad je skuhaj kod kuće.',
        why: 'To je dobar korak prema cilju od 50,00 KM mjesečno.',
      });
      expect(textsOf({ noticed: { id: '2', text: 'Na kupovinu {IDE}, a {OBICNO}.' }, start: { id: '2', text: 'Kupuj samo ono što je na spisku i {USTEDIS}.' }, why: 'To je dovoljno za cilj {CILJ}.' })).toEqual({
        noticed: 'Na kupovinu ide 170,00 KM mjesečno, a obično ide 100,00 KM mjesečno.',
        start: 'Kupuj samo ono što je na spisku i uštediš 70,00 KM mjesečno.',
        why: 'To je dovoljno za cilj od 50,00 KM mjesečno.',
      });
      expect(textsOf({ ...good, noticed: { id: '2', text: 'Na kupovinu ide {VISE}.' } })).toMatchObject({ noticed: 'Na kupovinu ide 70,00 KM mjesečno više nego obično.' });
      expect(textsOf({ ...good, start: { id: '3', text: 'Ako Netflix ne koristiš, otkaži ga i {USTEDIS}.' } })).toMatchObject({ start: 'Ako Netflix ne koristiš, otkaži ga i uštediš 19,54 KM mjesečno.' });
    });

    it('gives no marker for what is not known, or when a habit stops', () => {
      expect(facts.suggestions.map(({ noticed, start }) => [Object.keys(noticed), Object.keys(start)])).toEqual([[['IDE', 'PUTA'], ['SMANJI', 'USTEDIS']], [['IDE', 'OBICNO', 'VISE'], ['USTEDIS']], [['IDE'], ['USTEDIS']]]);
      expect(factsForModel([{ ...suggestions[0]!, less: 9 }], null).suggestions[0]).toMatchObject({ stops: true, start: { USTEDIS: 'uštediš 34,66 KM mjesečno' } });
    });

    const start = (text: string, id = '1') => ({ start: { id, text } });
    const noticed = (text: string, id = '1') => ({ noticed: { id, text } });
    it.each<[string, object, RegExp]>([
      ['an unknown id', start('Kafu skuhaj kod kuće.', '9'), /^every "id"/],
      ['a number of its own, also a right one', start('Kafu smanji i uštediš 34,66 KM mjesečno.'), /^start has a number/],
      ['a count for a month', noticed('Kafa se ponavlja 9 puta mjesečno.'), /^noticed has a number/],
      ['the usual amount as the present one', noticed('Na hranu sada ide 300 KM mjesečno.', '2'), /^noticed has a number/],
      ['what it costs in place of what it saves', start('Kafu smanji, na nju {IDE}.'), /^start has a marker/],
      ['a saving in what stands out', noticed('Na kafi {USTEDIS}.'), /^noticed has a marker/],
      ['a saving in the reason', { why: 'Tako {USTEDIS}.' }, /^why has a marker/],
      ['the goal as a saving', { why: 'Tako ti ostaje iznos {CILJ}.' }, /right after the word "cilj"/],
      ['a target made of the saving', start('Smanji kafu na {USTEDIS}.'), /changes what it says/],
      ['a changed amount', start('Kafu smanji i oko {USTEDIS}.'), /changes what it says/],
      ['the opposite', start('Uz kafu ne {USTEDIS}.'), /changes what it says/],
      ['more than the present amount', noticed('Na kafu {IDE} više.'), /changes what it says/],
      ['its own words about what is usual', noticed('Na kupovinu obično {IDE}.', '2'), /what is usual/],
      ['the same word twice', noticed('Na kafu ide {IDE}.'), /same word twice/],
      ['words about another suggestion', noticed('Na Netflix {IDE}.'), /another suggestion/],
      ['a saving in its own words', noticed('Kafa: tu možeš uštedjeti.'), /already speaks about saving/],
      ['a goal that is not reached', { why: 'To je dovoljno za cilj {CILJ}.' }, /"reachesGoal" is false/],
      ['medicine', { why: 'Štedi i na lijekovima.' }, /^it mentions/],
      ['health', { why: 'Manje troši i na zdravlje.' }, /^it mentions/],
      ['vitamins', { why: 'Preskoči vitamine i medicinske troškove.' }, /^it mentions/],
      ['a phone', { why: 'Manje troši i na telefon.' }, /^it mentions/],
      ['internet', start('Uštedi i na internetu, pa {USTEDIS}.'), /^it mentions/],
      ['water', { why: 'Manje troši na vodu.' }, /^it mentions/],
      ['a doctor', { why: 'Preskoči preglede.' }, /^it mentions/],
      ['therapy and kindergarten', { why: 'Štedi i na terapiji i vrtiću.' }, /^it mentions/],
      ['rent', start('Nađi jeftiniju kiriju, a kafu skuhaj kod kuće.'), /^it mentions/],
      ['nothing', { why: ' ' }, /^a text/],
      ['a lecture', { why: 'Kafa je navika. '.repeat(20) }, /^a text/],
    ])('refuses %s', (_name, change, problem) => expect(textsOf({ ...good, ...change })).toMatch(problem));

    it('may say ordinary words that only look like a bill, and has no goal to mention without one', () => {
      expect(textsOf({ ...good, why: 'Pregled troškova pomaže, a voda je dobra zamjena.' })).toMatchObject({ why: expect.any(String) });
      expect(textsOf(good, { ...facts, goal: null })).toMatch(/^why has a marker/);
    });
  });

  it('is hidden when an amount has moved by more than a tenth, in either direction', () => {
    const from = [{ id: 'kategorija food', amount: 100_000, saving: 50_000 }];
    const now = (amount: number, saving: number, id = 'kategorija food') => hasSameAmounts(from, [{ id, amount, saving }]);
    expect(now(100_000, 50_000)).toBe(true);
    expect(now(90_000, 45_000)).toBe(true);
    expect(now(111_000, 55_000)).toBe(true);
    expect(now(10_000, 5000)).toBe(false);
    expect(now(89_900, 50_000)).toBe(false);
    expect(now(100_000, 60_000)).toBe(false);
    expect(now(100_000, 50_000, 'kaf')).toBe(false);
    expect(hasSameAmounts(from, [])).toBe(false);
  });

  it('never gets a bill, medicine or an amount of zero to speak about', async () => {
    await fill();
    const { cuts } = (await savings()).facts;
    const { suggestions } = factsForModel(firstSuggestions(cuts, 100_000), 100_000);
    expect(suggestions.map(({ what }) => what)).toEqual(['Kafa sa Emirom', 'Netflix']);
  });
});
