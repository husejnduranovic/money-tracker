import { randomUUID } from 'node:crypto';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { startApp, type TestApp, type TestUser } from './setup/app.js';

let test: TestApp;
let ana: TestUser;
let emir: TestUser;
let lejla: TestUser;

beforeAll(async () => void (test = await startApp()));
afterAll(() => test.app.close());
beforeEach(async () => {
  [ana, emir, lejla] = (await Promise.all(
    ['Ana', 'Emir', 'Lejla'].map((name) => test.createUser(name)),
  )) as [TestUser, TestUser, TestUser];
});

const deleteAccount = (user: TestUser, change: object = {}) =>
  user.delete('/me', { deleteGroupExpenses: false, ...change });
const group = (id: string) =>
  test.prisma.space.findUnique({ where: { id }, include: { members: true, expenses: true } });

describe('GET /me', () => {
  it('lists my private space first, then my groups by name', async () => {
    await ana.createGroup('Škola');
    await ana.createGroup('Čuvanje');
    const { body } = await ana.get('/me');
    expect(body).toMatchObject({ id: ana.id, name: 'Ana', currentSpaceId: ana.privateSpaceId });
    expect(body.spaces.map(({ name }: { name: string | null }) => name)).toEqual([null, 'Čuvanje', 'Škola']);
  });

  it('only the owner of the app can mark wrongly read sentences', async () => {
    expect((await ana.get('/me')).body.canMarkWrong).toBe(false);
    test.allowed.add('vlasnik@example.com');
    await test.prisma.user.update({ where: { id: ana.id }, data: { email: 'vlasnik@example.com' } }); // OWNER_EMAIL in vitest.config.ts
    expect((await ana.get('/me')).body.canMarkWrong).toBe(true);
    expect((await emir.get('/me')).body.canMarkWrong).toBe(false);
  });
});

describe('the export', () => {
  it('has readable dates, amounts and Bosnian letters, and is safe to open in Excel', async () => {
    const stan = await ana.createGroup('Stan; "naš"');
    await ana.addExpense(ana.privateSpaceId, { item: '=1+1', amount: 1500, currency: 'EUR', date: '2026-01-05' });
    await ana.addExpense(stan, { item: 'Čaj', amount: 123_450, date: '2026-01-06' });
    const response = await ana.get('/me/export.csv');
    expect(response.headers['content-type']).toBe('text/csv; charset=utf-8');
    expect(response.headers['content-disposition']).toMatch(/^attachment; filename="?troskovi-.+\.csv"?$/);
    expect(response.text.replace('\uFEFF', '').split('\r\n')).toEqual([
      'Datum;Prostor;Stavka;Kategorija;Iznos (KM);Uneseni iznos;Unesena valuta',
      "05.01.2026.;Privatno;'=1+1;Kafa i piće;29,34;15,00;EUR",
      '06.01.2026.;"Stan; ""naš""";Čaj;Kafa i piće;1234,50;1234,50;KM',
      '',
    ]);
  });
});

describe('deleting an account', () => {
  it('deletes everything private and ends every session', async () => {
    await ana.addExpense(ana.privateSpaceId);
    const response = await deleteAccount(ana);
    expect(response.status).toBe(204);
    expect(response.headers['set-cookie']?.[0]).toMatch(/^session=;/);
    expect((await ana.get('/me')).status).toBe(401);
    expect(await test.prisma.user.count({ where: { id: ana.id } })).toBe(0);
    expect(await test.prisma.session.count({ where: { userId: ana.id } })).toBe(0);
    expect(await group(ana.privateSpaceId)).toBeNull();
    expect(await test.prisma.expense.count({ where: { spaceId: ana.privateSpaceId } })).toBe(0);
  });

  it('keeps group expenses without a name, and the owner can edit them', async () => {
    const id = await test.createGroupWith(ana, emir);
    await emir.addExpense(id);
    await deleteAccount(emir);
    const { body } = await ana.get(`/spaces/${id}/expenses`);
    expect(body.expenses).toMatchObject([{ createdBy: null, canEdit: true }]);
  });

  it('deletes my group expenses too if I ask for that', async () => {
    const id = await test.createGroupWith(ana, emir);
    await emir.addExpense(id, { item: 'Emir' });
    await ana.addExpense(id, { item: 'Ana' });
    await deleteAccount(emir, { deleteGroupExpenses: true });
    expect((await group(id))?.expenses.map(({ item }) => item)).toEqual(['Ana']);
  });

  describe.each<[string, (groupId: string) => ReturnType<TestUser['send']>]>([
    ['left', (id) => emir.post(`/spaces/${id}/leave`, {})],
    ['was removed from', (id) => ana.delete(`/spaces/${id}/members/${emir.id}`)],
  ])('with expenses in a group I %s', (_name, goAway) => {
    let id: string;
    beforeEach(async () => {
      id = await test.createGroupWith(ana, emir);
      await ana.addExpense(id, { item: 'Ana' });
      await emir.addExpense(id, { item: 'Emir' });
      expect((await goAway(id)).status).toBe(204);
    });

    it("deletes them if I ask for that, and nobody else's", async () => {
      expect((await deleteAccount(emir, { deleteGroupExpenses: true })).status).toBe(204);
      const { body } = await ana.get(`/spaces/${id}/expenses`);
      expect(body.expenses).toMatchObject([{ item: 'Ana', createdBy: { isMe: true } }]);
      expect(body.expenses).toHaveLength(1);
    });

    it('otherwise keeps them without a name', async () => {
      expect((await deleteAccount(emir)).status).toBe(204);
      const { body } = await ana.get(`/spaces/${id}/expenses`);
      expect(body.expenses).toHaveLength(2);
      expect(body.expenses).toContainEqual(
        expect.objectContaining({ item: 'Emir', createdBy: null, canEdit: true }),
      );
    });

    it('keeps them when the account could not be deleted', async () => {
      await emir.createGroup('Moja'); // its deletion needs a confirmation, which is missing
      const response = await deleteAccount(emir, { deleteGroupExpenses: true });
      expect(response.body).toEqual({ error: 'last_member' });
      expect((await group(id))?.expenses).toHaveLength(2);
    });
  });

  it('gives my group to the longest-standing member', async () => {
    const id = await test.createGroupWith(ana, emir, lejla);
    await deleteAccount(ana);
    const after = await group(id);
    expect(after?.ownerId).toBe(emir.id);
    expect(after?.members.map(({ userId }) => userId).sort()).toEqual([emir.id, lejla.id].sort());
  });

  it('gives my group to the member I pick', async () => {
    const id = await test.createGroupWith(ana, emir, lejla);
    await deleteAccount(ana, { newOwners: { [id]: lejla.id } });
    expect((await group(id))?.ownerId).toBe(lejla.id);
  });

  it.each([
    ["isn't a member", () => randomUUID(), 404],
    ['is me', () => ana.id, 400],
    ['is me in capital letters', () => ana.id.toUpperCase(), 400],
  ])('changes nothing when the picked owner %s', async (_name, pick, status) => {
    const id = await test.createGroupWith(ana, emir);
    await ana.addExpense(ana.privateSpaceId);
    const response = await deleteAccount(ana, { deleteGroupExpenses: true, newOwners: { [id]: pick() } });
    expect(response.status).toBe(status);
    expect((await group(id))?.ownerId).toBe(ana.id);
    expect((await group(ana.privateSpaceId))?.expenses).toHaveLength(1);
    expect((await ana.get('/me')).status).toBe(200);
  });

  it('keeps the group when the promised owner has just left', async () => {
    const id = await test.createGroupWith(ana, emir);
    await emir.post(`/spaces/${id}/leave`, {});
    const response = await deleteAccount(ana, { newOwners: { [id]: emir.id } });
    expect(response.status).toBe(404);
    expect((await group(id))?.ownerId).toBe(ana.id);
  });

  it('deletes a group that has nobody else, but only after the warning', async () => {
    const id = await ana.createGroup();
    await ana.addExpense(id);
    const unaware = await deleteAccount(ana, { deleteGroupExpenses: true });
    expect(unaware.body).toEqual({ error: 'last_member' });
    expect((await group(id))?.expenses).toHaveLength(1);

    const response = await deleteAccount(ana, { groupsToDelete: [id.toUpperCase()] });
    expect(response.status).toBe(204);
    expect(await group(id)).toBeNull();
  });

  it('never deletes a group that still has members, even when asked to', async () => {
    const id = await test.createGroupWith(ana, emir);
    expect((await deleteAccount(ana, { groupsToDelete: [id] })).status).toBe(204);
    expect((await group(id))?.ownerId).toBe(emir.id);
  });

  it('waits for a group before locking anything else, so two requests never block each other', async () => {
    const id = await test.createGroupWith(ana, emir);
    const response = await test.whileWaiting(
      id,
      () => deleteAccount(emir),
      // What removing Emir would need at this moment. Fails at once if it is already locked.
      (tx) => tx.$queryRaw`
        SELECT 1 FROM "Space" WHERE id = ${emir.privateSpaceId}::uuid FOR KEY SHARE NOWAIT`,
    );
    expect(response.status).toBe(204);
  });

  it('understands group ids in capital letters', async () => {
    const id = await test.createGroupWith(ana, emir, lejla);
    await deleteAccount(ana, { newOwners: { [id.toUpperCase()]: lejla.id.toUpperCase() } });
    expect((await group(id))?.ownerId).toBe(lejla.id);
  });

  it('two members of the same groups can do it at once', async () => {
    const first = await test.createGroupWith(ana, emir, lejla);
    const second = await test.createGroupWith(emir, ana, lejla);
    const responses = await Promise.all([deleteAccount(ana), deleteAccount(emir)]);
    expect(responses.map(({ status }) => status)).toEqual([204, 204]);
    for (const id of [first, second]) {
      const after = await group(id);
      expect(after?.ownerId).toBe(lejla.id);
      expect(after?.members).toHaveLength(1);
    }
  });
});
