import { firstSuggestions, savingsSchema, type ReadySavings, type Savings } from '@money-tracker/shared';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { factsForModel, hasOnlyNumbers, problemWith } from '../src/ai/advice.js';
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
  const AMOUNTS = ['26,66 KM', '150,00 KM', '1.030,40 KM'];
  it.each([
    'Ostaje ti 26,66 KM mjesečno.',
    'Cilj je 150 KM, ili 150,00 KM.',
    'Bez toga ostaje 1.030,40 KM.',
    'Sa 9 na 6 puta sedmično.',
    'Umjesto devet, šest puta sedmično.',
    'Kafa manje. Šta ti treba, to ostaje. Par puta skuhaj kod kuće.',
    'Sa 9 na 6 puta sedmično, a mjesečno ostaje 26,66 KM.',
    'Umjesto 9 puta u sedmici, 6 puta. Često je dovoljno i to.',
    'Nedjeljom skuhaj kafu kod kuće.',
    'Kafa ide sa 9 na 6 puta sedmično, što štedi 26,66 KM mjesečno.',
    'Kupi ono što ti zaista treba, i nešto prosto za posao.',
    'Najmanje truda traži kafa kod kuće.',
    'Za mjesec dana ostaje 26,66 KM, bez velikih promjena u svakodnevnom životu.',
    'Jedna ideja je da kafu skuhaš kod kuće.',
    'Uz male promjene u svakodnevnim troškovima ostaje 26,66 KM.',
  ])('accepts: %s', (text) => expect(hasOnlyNumbers(text, AMOUNTS, [9, 6])).toBe(true));

  it.each([
    'Ostaje ti 26,67 KM.',
    'Ostaje ti 27 KM.',
    'Ostaje ti oko 26 KM.',
    'Ostaje ti 26,66.',
    'Ostaje ti 26,66 KM sedmično.',
    'Ostaje ti 26,66 KM dnevno.',
    'Godišnje je to mnogo.',
    'Za 12 mjeseci ostaje više.',
    'Kafa je 9 KM.',
    'Sa 9 na 5 puta.',
    'Pet puta sedmično.',
    'Dvadeset maraka manje.',
    'Dvije marke manje.',
    'Upola manje kafe.',
    'To je 30% manje.',
    'To je trideset posto manje.',
    'To je 13,63 €.',
    'To je 26,66 eura.',
    'Pogledaj https://primjer.ba',
    'To si odlučio/la sam.',
    'Kupuj jednom sedmično.',
    'Шест пута.',
    'Ostaje ti pedesetak KM mjesečno.',
    'Ostaje ti dvadesetak KM.',
    'Ostaje ti desetak KM.',
    'Ostaje ti milion KM.',
    'Ostaje ti stotinjak.',
    'Ostaje ti sto KM.',
    'Ostaje ti petsto.',
    'Ostaje ti devet KM mjesečno.',
    'Ostaje ti par KM.',
    'Ostaje ti 26,66 KM na dan.',
    'Ostaje ti 26,66 KM u sedmici.',
    'Svake sedmice ostaje ti 26,66 KM.',
    'Ostaje ti 1.026,66 KM.',
    'Kafu popij samo jedan put sedmično.',
    'Kafu pij svaki drugi dan.',
    'Kafu pij par puta sedmično.',
    'Jedna kafa manje.',
    'Ostaje ti saves mjesečno.',
    'Popij samo jednu.',
    'Preskoči kafu jedan dan.',
    'Odloži kafu za pola sata.',
  ])('refuses: %s', (text) => expect(hasOnlyNumbers(text, AMOUNTS, [9, 6])).toBe(false));

  describe('knows which number belongs where', () => {
    const cut = { isRest: false, usual: null, times: null, name: null };
    const facts = factsForModel(
      [
        { cut: { ...cut, id: 'kaf', kind: 'habit', category: 'drinks', name: 'Kafa', amount: 7800, times: 9, max: 9, suggested: 4 }, less: 4, saving: 3466 },
        { cut: { ...cut, id: 'kategorija shopping', kind: 'category', category: 'shopping', amount: 17_000, usual: 10_000, max: 8, suggested: 7 }, less: 7, saving: 7000 },
        { cut: { ...cut, id: 'netflix', kind: 'subscription', category: 'entertainment', name: 'Netflix', amount: 1954, max: 1, suggested: 1 }, less: 1, saving: 1954 },
      ],
      5000,
    );
    const good = {
      noticed: { id: '1', text: 'Kafa se ponavlja 9 puta sedmično i to je 78 KM mjesečno.' },
      start: { id: '1', text: 'Ako sa 9 siđeš na 5 puta sedmično, uštediš 34,66 KM mjesečno. Kafu nekad skuhaj kod kuće.' },
      why: 'To je dobar korak prema cilju od 50 KM mjesečno.',
    };
    const shopping = { id: '2', text: 'Kupovina sada košta 170,00 KM mjesečno, a obično je to 100,00 KM mjesečno.' };

    it('accepts good answers', () => {
      expect(problemWith(good, facts)).toBeNull();
      expect(problemWith({ ...good, noticed: shopping }, facts)).toBeNull();
      expect(problemWith({ ...good, noticed: { id: '2', text: 'Za kupovinu ide 70 KM mjesečno više nego obično.' } }, facts)).toBeNull();
      expect(problemWith({ noticed: shopping, start: { id: '2', text: 'Kupuj samo ono što je na spisku i uštediš 70 KM mjesečno.' }, why: 'To je dovoljno za cilj od 50 KM mjesečno.' }, facts)).toBeNull();
      expect(problemWith({ ...good, start: { id: '3', text: 'Ako Netflix ne koristiš, otkaži ga i uštediš 19,54 KM mjesečno.' } }, facts)).toBeNull();
    });

    const start = (text: string, id = '1') => ({ start: { id, text } });
    const noticed = (text: string, id = '1') => ({ noticed: { id, text } });
    it.each<[string, object, RegExp]>([
      ['an unknown id', start('Kafu skuhaj kod kuće.', '9'), /^every "id"/],
      ['an amount that nobody calculated', start('Uštediš 35 KM mjesečno.'), /^start has a number/],
      ['what it costs in place of what it saves', start('Kafu smanji i uštediš 78 KM mjesečno.'), /^start has a number/],
      ['the saving of another suggestion', start('Kafu smanji i uštediš 70 KM mjesečno.'), /^start has a number/],
      ['the counts the wrong way round', start('Kafa ide sa 5 na 9 puta sedmično.'), /wrong way round/],
      ['an amount in the reason', { why: 'Tako uštediš 34,66 KM mjesečno.' }, /^why has a number/],
      ['an amount without a period', start('Kafu smanji i uštediš 34,66 KM.'), /without "mjesečno"/],
      ['the usual amount as the present one', noticed('Kupovina sada košta 100 KM mjesečno, a obično 170 KM mjesečno.', '2'), /wrong places/],
      ['the whole amount as the difference', noticed('Za kupovinu ide 170 KM mjesečno više nego obično.', '2'), /wrong places/],
      ['a saving in what stands out', noticed('Na kafi uštediš 78 KM mjesečno.'), /already speaks about saving/],
      ['words about another suggestion', noticed('Netflix je 78 KM mjesečno.'), /another suggestion/],
      ['a goal that is not reached', { why: 'To je dovoljno za cilj od 50 KM mjesečno.' }, /"reachesGoal" is false/],
      ['medicine', { why: 'Štedi i na lijekovima.' }, /^it mentions/],
      ['therapy and kindergarten', { why: 'Štedi i na terapiji i vrtiću.' }, /^it mentions/],
      ['rent', start('Nađi jeftiniju kiriju, a kafu skuhaj kod kuće.'), /^it mentions/],
      ['an amount in words', noticed('Kafa je pedesetak KM mjesečno.'), /^noticed has a number/],
      ['nothing', { why: ' ' }, /^a text/],
      ['a lecture', { why: 'Kafa je navika. '.repeat(20) }, /^a text/],
    ])('refuses %s', (_name, change, problem) => expect(problemWith({ ...good, ...change }, facts)).toMatch(problem));

    it('may say ordinary words that only look like a bill, and has no goal to mention without one', () => {
      expect(problemWith({ ...good, why: 'Pregled troškova pomaže, a voda je dobra zamjena.' }, facts)).toBeNull();
      expect(problemWith(good, { ...facts, goal: null })).toMatch(/^why has a number/);
    });
  });

  it('never gets a bill, medicine or an amount of zero to speak about', async () => {
    await fill();
    const { cuts } = (await savings()).facts;
    const { suggestions } = factsForModel(firstSuggestions(cuts, 100_000), 100_000);
    expect(suggestions.map(({ what }) => what)).toEqual(['Kafa sa Emirom', 'Netflix']);
  });
});
