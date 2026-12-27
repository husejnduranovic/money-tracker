import { randomUUID } from 'node:crypto';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { expenseInput, startApp, type TestApp, type TestUser } from './setup/app.js';

let test: TestApp;
let owner: TestUser;
let member: TestUser;
let third: TestUser;

beforeAll(async () => void (test = await startApp()));
afterAll(() => test.app.close());
beforeEach(async () => {
  [owner, member, third] = (await Promise.all(
    ['Vlasnik', 'Član', 'Treći'].map((name) => test.createUser(name)),
  )) as [TestUser, TestUser, TestUser];
});

const memberIds = async (spaceId: string) =>
  (await test.prisma.spaceMember.findMany({ where: { spaceId } })).map(({ userId }) => userId);
const ownerOf = async (spaceId: string) =>
  (await test.prisma.space.findUniqueOrThrow({ where: { id: spaceId } })).ownerId;
const exists = async (spaceId: string) =>
  (await test.prisma.space.count({ where: { id: spaceId } })) === 1;

describe('a private space', () => {
  it('has exactly one member, who owns it', async () => {
    expect(await memberIds(owner.privateSpaceId)).toEqual([owner.id]);
    expect(await ownerOf(owner.privateSpaceId)).toBe(owner.id);
  });

  it("can't get invites, members, a new owner or a name, and can't be left or deleted", async () => {
    const id = owner.privateSpaceId;
    const responses = [
      await owner.get(`/spaces/${id}/invites`),
      await owner.post(`/spaces/${id}/invites`),
      await owner.delete(`/spaces/${id}/invites/${randomUUID()}`),
      await owner.post(`/spaces/${id}/transfer`, { userId: member.id }),
      await owner.delete(`/spaces/${id}/members/${owner.id}`),
      await owner.post(`/spaces/${id}/leave`, { deleteGroup: true }),
      await owner.patch(`/spaces/${id}`, { name: 'Moje' }),
      await owner.delete(`/spaces/${id}`, { name: '' }),
    ];
    for (const response of responses) {
      expect(response.status).toBe(409);
      expect(response.body).toEqual({ error: 'private_space' });
    }
    expect(await memberIds(id)).toEqual([owner.id]);
    expect(await test.prisma.invite.count({ where: { spaceId: id } })).toBe(0);
  });

  it("can't be joined, even if an invite for it somehow exists", async () => {
    const group = await owner.createGroup();
    const { id, token } = await owner.createInvite(group);
    await test.prisma.invite.update({ where: { id }, data: { spaceId: owner.privateSpaceId } });
    expect((await member.get(`/invites/${token}`)).body).toEqual({ error: 'invite_invalid' });
    expect((await member.post(`/invites/${token}/accept`)).status).toBe(404);
    expect(await memberIds(owner.privateSpaceId)).toEqual([owner.id]);
  });

  it('exists only once per user, also in the database itself', async () => {
    await expect(
      test.prisma.space.create({ data: { type: 'private', ownerId: owner.id } }),
    ).rejects.toMatchObject({ code: 'P2002' });
  });
});

describe('a group', () => {
  it('starts with its owner as the only member', async () => {
    const id = await owner.createGroup('Stan');
    const { body } = await owner.get(`/spaces/${id}`);
    expect(body).toEqual({
      id,
      type: 'group',
      name: 'Stan',
      isOwner: true,
      members: [{ id: owner.id, name: 'Vlasnik', isOwner: true, isMe: true }],
    });
  });

  it('can be renamed by the owner', async () => {
    const id = await owner.createGroup();
    expect((await owner.patch(`/spaces/${id}`, { name: ' More 2027 ' })).body.name).toBe('More 2027');
  });

  it.each([{}, { name: 'Dom', ownerId: 'x' }, { monthlyBudget: 0 }, { monthlyBudget: 10.5 }, { monthlyBudget: '100' }, { monthlyBudget: 100_000_001 }])('refuses the change %j', async (change) => {
    const id = await owner.createGroup();
    expect((await owner.patch(`/spaces/${id}`, change)).body).toEqual({ error: 'invalid_input' });
  });

  it.each(['', '   ', 'a'.repeat(61), 'dva\nreda'])('refuses the name %j', async (name) => {
    expect((await owner.post('/spaces', { name })).body).toEqual({ error: 'invalid_input' });
  });

  it('is deleted only when its name is typed correctly', async () => {
    const id = await test.createGroupWith(owner, member);
    const expense = await member.addExpense(id);
    const wrong = await owner.delete(`/spaces/${id}`, { name: 'porodica' });
    expect(wrong.body).toEqual({ error: 'name_mismatch' });
    expect(await exists(id)).toBe(true);

    expect((await owner.delete(`/spaces/${id}`, { name: 'Porodica' })).status).toBe(204);
    expect(await exists(id)).toBe(false);
    expect(await test.prisma.expense.count({ where: { id: expense.id } })).toBe(0);
  });

  it('sends everyone who had it open back to their private space when deleted', async () => {
    const id = await test.createGroupWith(owner, member);
    await member.patch('/me', { currentSpaceId: id });
    await owner.patch('/me', { currentSpaceId: id });
    await owner.delete(`/spaces/${id}`, { name: 'Porodica' });
    const users = await test.prisma.user.findMany({ where: { id: { in: [owner.id, member.id] } } });
    for (const user of users) {
      const own = user.id === owner.id ? owner.privateSpaceId : member.privateSpaceId;
      expect(user.currentSpaceId).toBe(own);
    }
  });
});

describe('a budget', () => {
  const budgetOf = async (user: TestUser, id: string) => (await user.get(`/spaces/${id}/summary`)).body.budget;

  it('is set, changed and removed by the owner, and never touches the name', async () => {
    const group = await test.createGroupWith(owner, member);
    for (const id of [owner.privateSpaceId, group]) {
      expect(await budgetOf(owner, id)).toBeNull();
      expect((await owner.patch(`/spaces/${id}`, { monthlyBudget: 50_000 })).status).toBe(200);
      expect(await budgetOf(owner, id)).toMatchObject({ amount: 50_000, spent: 0 });
      await owner.addExpense(id, { amount: 60_000 });
      expect(await budgetOf(owner, id)).toMatchObject({ spent: 60_000, state: { kind: 'spent', by: 10_000 } });
      expect((await owner.patch(`/spaces/${id}`, { monthlyBudget: null })).status).toBe(200);
      expect(await budgetOf(owner, id)).toBeNull();
    }
    expect((await owner.get(`/spaces/${group}`)).body.name).toBe('Porodica');
  });

  it('of a group is seen by its members, but only the owner changes it', async () => {
    const id = await test.createGroupWith(owner, member);
    await owner.patch(`/spaces/${id}`, { monthlyBudget: 50_000 });
    expect(await budgetOf(member, id)).toMatchObject({ amount: 50_000 });
    expect((await member.patch(`/spaces/${id}`, { monthlyBudget: 1 })).body).toEqual({ error: 'not_allowed' });
    expect(await budgetOf(member, id)).toMatchObject({ amount: 50_000 });
  });

  it('is not seen or changed by a stranger, in a group or in a private space', async () => {
    for (const id of [owner.privateSpaceId, await test.createGroupWith(owner, member)]) {
      await owner.patch(`/spaces/${id}`, { monthlyBudget: 50_000 });
      expect((await third.patch(`/spaces/${id}`, { monthlyBudget: 1 })).body).toEqual({ error: 'not_found' });
      expect((await third.get(`/spaces/${id}/summary`)).body).toEqual({ error: 'not_found' });
      expect(await budgetOf(owner, id)).toMatchObject({ amount: 50_000 });
    }
  });
});

describe('leaving', () => {
  it('keeps the expenses with the name, ends access and opens the private space', async () => {
    const id = await test.createGroupWith(owner, member, third);
    const expense = await member.addExpense(id); // also makes the group their current space
    await third.patch('/me', { currentSpaceId: id });

    expect((await member.post(`/spaces/${id}/leave`, {})).status).toBe(204);
    const user = await test.prisma.user.findUniqueOrThrow({ where: { id: member.id } });
    expect(user.currentSpaceId).toBe(member.privateSpaceId);
    expect((await member.get(`/spaces/${id}`)).status).toBe(404);
    expect((await member.patch('/me', { currentSpaceId: id })).status).toBe(404);
    // Someone else who has the group open stays there.
    expect(await third.currentSpaceId()).toBe(id);

    const { body } = await owner.get(`/spaces/${id}/expenses`);
    expect(body.expenses).toMatchObject([
      { id: expense.id, createdBy: { name: 'Član', isMe: false }, canEdit: true },
    ]);
  });

  it('lets the owner fix or delete the expenses of someone who left', async () => {
    const id = await test.createGroupWith(owner, member);
    const expense = await member.addExpense(id);
    await member.post(`/spaces/${id}/leave`, {});
    const change = { item: 'Čaj', category: 'drinks', date: expense.date, amount: 250, currency: 'BAM' };
    const { status, body } = await owner.patch(`/expenses/${expense.id}`, change);
    expect(status).toBe(200);
    expect(body).toMatchObject({ item: 'Čaj', amount: 250, createdBy: { name: 'Član' } });
    expect((await owner.delete(`/expenses/${expense.id}`)).status).toBe(204);
  });

  it('is refused for the owner while there are other members', async () => {
    const id = await test.createGroupWith(owner, member);
    const response = await owner.post(`/spaces/${id}/leave`, { deleteGroup: true });
    expect(response.body).toEqual({ error: 'owner_must_transfer' });
    expect(await exists(id)).toBe(true);
  });

  it('deletes the group with its last member only after a clear confirmation', async () => {
    const id = await owner.createGroup();
    expect((await owner.post(`/spaces/${id}/leave`, {})).body).toEqual({ error: 'last_member' });
    expect(await exists(id)).toBe(true);
    expect((await owner.post(`/spaces/${id}/leave`, { deleteGroup: true })).status).toBe(204);
    expect(await exists(id)).toBe(false);
  });
});

describe('a new owner', () => {
  it('must be a member, and then the old owner can leave', async () => {
    const id = await test.createGroupWith(owner, member);
    const toStranger = await owner.post(`/spaces/${id}/transfer`, { userId: third.id });
    expect(toStranger.status).toBe(404);
    expect(await ownerOf(id)).toBe(owner.id);

    expect((await owner.post(`/spaces/${id}/transfer`, { userId: member.id })).status).toBe(204);
    expect(await ownerOf(id)).toBe(member.id);
    expect((await owner.post(`/spaces/${id}/invites`)).status).toBe(403);
    expect((await owner.post(`/spaces/${id}/leave`, {})).status).toBe(204);
    expect(await memberIds(id)).toEqual([member.id]);
  });
});

describe('removing a member', () => {
  it('ends access, resets their space and cancels open invite links', async () => {
    const id = await test.createGroupWith(owner, member);
    const { token } = await owner.createInvite(id);
    await member.patch('/me', { currentSpaceId: id });

    expect((await owner.delete(`/spaces/${id}/members/${member.id}`)).status).toBe(204);
    expect(await memberIds(id)).toEqual([owner.id]);
    const user = await test.prisma.user.findUniqueOrThrow({ where: { id: member.id } });
    expect(user.currentSpaceId).toBe(member.privateSpaceId);
    expect((await member.post(`/invites/${token}/accept`)).body).toEqual({ error: 'invite_invalid' });
    expect((await owner.get(`/spaces/${id}/invites`)).body).toEqual({ invites: [] });
  });

  it("doesn't work on the owner or on someone who isn't a member", async () => {
    const id = await test.createGroupWith(owner, member);
    const self = await owner.delete(`/spaces/${id}/members/${owner.id}`);
    expect(self.body).toEqual({ error: 'owner_must_transfer' });
    expect((await owner.delete(`/spaces/${id}/members/${third.id}`)).status).toBe(404);
    expect(await memberIds(id)).toHaveLength(2);
  });
});

describe('ids in capital letters', () => {
  // The database treats them as the same id, so our own comparisons must too.
  it("don't let the owner remove themselves", async () => {
    const id = await test.createGroupWith(owner, member);
    const response = await owner.delete(`/spaces/${id}/members/${owner.id.toUpperCase()}`);
    expect(response.body).toEqual({ error: 'owner_must_transfer' });
    expect(await memberIds(id)).toContain(owner.id);
  });

  it('work like the normal ones', async () => {
    const id = await test.createGroupWith(owner, member);
    const upper = id.toUpperCase();
    const expense = await owner.addExpense(upper);
    expect((await owner.get(`/spaces/${upper}`)).body.id).toBe(id);
    expect((await owner.delete(`/expenses/${expense.id.toUpperCase()}`)).status).toBe(204);
    const transfer = { userId: member.id.toUpperCase() };
    expect((await owner.post(`/spaces/${upper}/transfer`, transfer)).status).toBe(204);
    expect(await ownerOf(id)).toBe(member.id);
  });
});

describe('at the same moment', () => {
  // Each test forces the order: the request waits for the space while something else changes.
  it('someone who has just become the owner can no longer leave', async () => {
    const id = await test.createGroupWith(owner, member);
    const response = await test.whileWaiting(
      id,
      () => member.post(`/spaces/${id}/leave`, {}),
      (tx) => tx.space.update({ where: { id }, data: { ownerId: member.id } }),
    );
    expect(response.body).toEqual({ error: 'owner_must_transfer' });
    expect(await memberIds(id)).toContain(member.id);
  });

  it("someone who has just left can't become the owner", async () => {
    const id = await test.createGroupWith(owner, member);
    const response = await test.whileWaiting(
      id,
      () => owner.post(`/spaces/${id}/transfer`, { userId: member.id }),
      (tx) => tx.spaceMember.deleteMany({ where: { spaceId: id, userId: member.id } }),
    );
    expect(response.status).toBe(404);
    expect(await ownerOf(id)).toBe(owner.id);
  });

  it.each<[string, (id: string, expenseId: string) => ReturnType<TestUser['send']>]>([
    ['save', (id) => member.post(`/spaces/${id}/expenses`, { saveKey: randomUUID(), openedBy: member.id, rows: [expenseInput()] })],
    ['edit', (_id, expenseId) => member.patch(`/expenses/${expenseId}`, expenseInput({ amount: 1 }))],
    ['delete', (_id, expenseId) => member.delete(`/expenses/${expenseId}`)],
    ['open the group', (id) => member.patch('/me', { currentSpaceId: id })],
  ])("someone who has just been removed can't %s", async (_name, send) => {
    const id = await test.createGroupWith(owner, member);
    const expense = await member.addExpense(id);
    await member.patch('/me', { currentSpaceId: member.privateSpaceId });
    const before = await test.prisma.expense.findMany({ where: { spaceId: id } });
    const response = await test.whileWaiting(
      id,
      () => send(id, expense.id),
      (tx) => tx.spaceMember.deleteMany({ where: { spaceId: id, userId: member.id } }),
    );
    expect(response.body).toEqual({ error: 'not_found' });
    expect(await test.prisma.expense.findMany({ where: { spaceId: id } })).toEqual(before);
    const user = await test.prisma.user.findUniqueOrThrow({ where: { id: member.id } });
    expect(user.currentSpaceId).toBe(member.privateSpaceId);
  });
});
