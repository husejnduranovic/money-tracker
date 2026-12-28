import { randomUUID } from 'node:crypto';
import request from 'supertest';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { expenseInput, ORIGIN, startApp, type Method, type TestApp, type TestUser } from './setup/app.js';

// The most important tests in the project: nobody can read, change or delete someone else's
// private expenses, or anything in a group they aren't in.
//
// Every endpoint must be listed below. The first test fails when a new one isn't, so an endpoint
// can't be added without deciding who may use it.

let test: TestApp;
let ana: TestUser; // has a private expense and owns a group
let emir: TestUser; // a member of Ana's group
let stranger: TestUser; // not in the group
let former: TestUser; // was in the group and has left it

/** Things that belong to Ana, or to her group. */
let target: {
  privateSpaceId: string;
  privateExpenseId: string;
  groupId: string;
  groupExpenseId: string;
  formerExpenseId: string; // written by the former member, still in the group
  inviteId: string;
};

const SAVE = (user: TestUser) => ({ saveKey: randomUUID(), openedBy: user.id, rows: [expenseInput({ item: 'Podmetnuto' })] });
const EDIT = expenseInput({ item: 'Podmetnuto', amount: 1 });

/** Reachable without login. */
const PUBLIC = [
  'GET /api/health',
  'GET /api/auth/google',
  'GET /api/auth/google/callback',
  'POST /api/auth/logout',
];

/** Work only with the logged-in user's own data. They take no id of anything that has an owner. */
const PERSONAL = [
  'GET /api/me',
  'DELETE /api/me',
  'GET /api/me/export.csv',
  'POST /api/spaces',
  'POST /api/extract/text', // only suggests, and never reads or saves an expense
];

/** The secret link itself gives access. Tested in invites.test.ts. */
const BY_INVITE_LINK = ['GET /api/invites/:token', 'POST /api/invites/:token/accept'];

/** Everything that names a space or an expense. A stranger must be refused. */
const PROTECTED: { route: string; path: (space: string, expense: string) => string; body?: (user: TestUser) => object }[] = [
  { route: 'PATCH /api/me', path: () => '/me' }, // the space is in the body, see below
  { route: 'GET /api/spaces/:id', path: (space) => `/spaces/${space}` },
  { route: 'PATCH /api/spaces/:id', path: (space) => `/spaces/${space}`, body: () => ({ name: 'Moje' }) },
  { route: 'DELETE /api/spaces/:id', path: (space) => `/spaces/${space}`, body: () => ({ name: 'Porodica' }) },
  { route: 'POST /api/spaces/:id/leave', path: (space) => `/spaces/${space}/leave`, body: () => ({ deleteGroup: true }) },
  { route: 'POST /api/spaces/:id/transfer', path: (space) => `/spaces/${space}/transfer`, body: () => ({ userId: stranger.id }) },
  { route: 'DELETE /api/spaces/:id/members/:userId', path: (space) => `/spaces/${space}/members/${emir.id}` },
  { route: 'GET /api/spaces/:id/invites', path: (space) => `/spaces/${space}/invites` },
  { route: 'POST /api/spaces/:id/invites', path: (space) => `/spaces/${space}/invites` },
  { route: 'DELETE /api/spaces/:id/invites/:inviteId', path: (space) => `/spaces/${space}/invites/${target.inviteId}` },
  { route: 'GET /api/spaces/:id/expenses', path: (space) => `/spaces/${space}/expenses` },
  { route: 'POST /api/spaces/:id/expenses', path: (space) => `/spaces/${space}/expenses`, body: SAVE },
  { route: 'GET /api/spaces/:id/summary', path: (space) => `/spaces/${space}/summary` },
  { route: 'GET /api/spaces/:id/details', path: (space) => `/spaces/${space}/details?from=2026-01-01&until=2026-01-31` },
  { route: 'GET /api/spaces/:id/savings/cut', path: (space) => `/spaces/${space}/savings/cut?id=kaf` },
  { route: 'GET /api/spaces/:id/categories/:category', path: (space) => `/spaces/${space}/categories/drinks` },
  { route: 'GET /api/spaces/:id/savings', path: (space) => `/spaces/${space}/savings` },
  { route: 'POST /api/spaces/:id/advice', path: (space) => `/spaces/${space}/advice`, body: () => ({ choices: [] }) },
  { route: 'PATCH /api/expenses/:id', path: (_space, expense) => `/expenses/${expense}`, body: () => EDIT },
  { route: 'DELETE /api/expenses/:id', path: (_space, expense) => `/expenses/${expense}` },
];

const methodOf = (route: string) => route.split(' ')[0]?.toLowerCase() as Method;

function send(user: TestUser, entry: (typeof PROTECTED)[number], space: string, expense: string) {
  const body = entry.route === 'PATCH /api/me' ? { currentSpaceId: space } : entry.body?.(user);
  return user.send(methodOf(entry.route), entry.path(space, expense), body);
}

/** Everything in the database that a forbidden request could have changed. */
async function snapshot() {
  const spaceId = { in: [target.privateSpaceId, target.groupId] };
  return {
    spaces: await test.prisma.space.findMany({ where: { id: spaceId }, orderBy: { id: 'asc' } }),
    members: await test.prisma.spaceMember.findMany({
      where: { spaceId },
      orderBy: [{ spaceId: 'asc' }, { userId: 'asc' }],
    }),
    invites: await test.prisma.invite.findMany({ where: { spaceId }, orderBy: { id: 'asc' } }),
    expenses: await test.prisma.expense.findMany({ where: { spaceId }, orderBy: { id: 'asc' } }),
    users: await test.prisma.user.findMany({
      where: { id: { in: [ana.id, emir.id, stranger.id, former.id] } },
      orderBy: { id: 'asc' },
    }),
  };
}

beforeAll(async () => {
  test = await startApp();
  [ana, emir, stranger, former] = await Promise.all(
    ['Ana', 'Emir', 'Stranac', 'Bivša'].map((name) => test.createUser(name)),
  ) as [TestUser, TestUser, TestUser, TestUser];
  const groupId = await test.createGroupWith(ana, emir, former);
  const formerExpense = await former.addExpense(groupId, { item: 'Stari trošak' });
  expect((await former.post(`/spaces/${groupId}/leave`, {})).status).toBe(204);
  target = {
    privateSpaceId: ana.privateSpaceId,
    privateExpenseId: (await ana.addExpense(ana.privateSpaceId, { item: 'Tajna' })).id,
    groupId,
    groupExpenseId: (await ana.addExpense(groupId, { item: 'Zajedničko' })).id,
    formerExpenseId: formerExpense.id,
    inviteId: (await ana.createInvite(groupId)).id,
  };
});
afterAll(() => test.app.close());

it('covers every endpoint the API has', () => {
  const { router } = test.app.getHttpAdapter().getInstance() as {
    router: { stack: { route?: { path: string; methods: Record<string, boolean> } }[] };
  };
  const existing = router.stack.flatMap(({ route }) =>
    route ? Object.keys(route.methods).map((method) => `${method.toUpperCase()} ${route.path}`) : [],
  );
  const listed = [...PUBLIC, ...PERSONAL, ...BY_INVITE_LINK, ...PROTECTED.map(({ route }) => route)];
  expect(existing.sort()).toEqual(listed.sort());
});

describe('without login', () => {
  it.each([...PERSONAL, ...BY_INVITE_LINK, ...PROTECTED.map(({ route }) => route)])(
    '%s is refused',
    async (route) => {
      const path = (route.split(' ')[1] ?? '').replace(/:\w+/g, randomUUID());
      const method = methodOf(route);
      const server = request(test.app.getHttpServer());
      const response = await server[method](path).set('Origin', ORIGIN);
      expect(response.status).toBe(401);
      expect(response.body).toEqual({ error: 'not_logged_in' });
    },
  );
});

describe.each([
  { who: 'a stranger', user: () => stranger },
  { who: 'a former member', user: () => former },
])('$who', ({ user }) => {
  it.each(PROTECTED)('gets "not found" and changes nothing in a group: $route', async (entry) => {
    const before = await snapshot();
    const response = await send(user(), entry, target.groupId, target.groupExpenseId);
    expect(response.status).toBe(404);
    expect(response.body).toEqual({ error: 'not_found' });
    expect(await snapshot()).toEqual(before);
  });
});

describe("someone else's private space", () => {
  // Emir shares a group with Ana, which must not give him anything in her private space.
  describe.each([
    { who: 'a stranger', user: () => stranger },
    { who: 'a member of the same group', user: () => emir },
  ])('$who', ({ user }) => {
    it.each(PROTECTED)('gets "not found" and changes nothing: $route', async (entry) => {
      const before = await snapshot();
      const response = await send(user(), entry, target.privateSpaceId, target.privateExpenseId);
      expect(response.status).toBe(404);
      expect(response.body).toEqual({ error: 'not_found' });
      expect(await snapshot()).toEqual(before);
    });
  });
});

it.each(PROTECTED)("can't be told apart from something that doesn't exist: $route", async (entry) => {
  const real = await send(stranger, entry, target.groupId, target.groupExpenseId);
  const missing = await send(stranger, entry, randomUUID(), randomUUID());
  expect(missing.status).toBe(real.status);
  expect(missing.body).toEqual(real.body);
});

describe('the same requests by people who are allowed', () => {
  // Without this, the tests above would also pass if the API refused everyone.
  it('Ana reads her private expense', async () => {
    const { body } = await ana.get(`/spaces/${target.privateSpaceId}/expenses`);
    expect(body.expenses).toMatchObject([{ id: target.privateExpenseId, item: 'Tajna' }]);
  });

  it('Emir reads the group, with who added what', async () => {
    const { body } = await emir.get(`/spaces/${target.groupId}/expenses`);
    expect(body.expenses).toMatchObject([
      { item: 'Zajedničko', createdBy: { name: 'Ana', isMe: false }, canEdit: false },
      { item: 'Stari trošak', createdBy: { name: 'Bivša', isMe: false }, canEdit: false },
    ]);
  });
});

describe('inside a group', () => {
  it("a member can't change or delete another member's expense, not even the owner's", async () => {
    for (const id of [target.groupExpenseId, target.formerExpenseId]) {
      expect((await emir.patch(`/expenses/${id}`, EDIT)).body).toEqual({ error: 'not_allowed' });
      expect((await emir.delete(`/expenses/${id}`)).status).toBe(403);
    }
    expect(await test.prisma.expense.count({ where: { spaceId: target.groupId } })).toBe(2);
  });

  it("the owner can't change a current member's expense either", async () => {
    const { id } = await emir.addExpense(target.groupId);
    expect((await ana.patch(`/expenses/${id}`, EDIT)).status).toBe(403);
    expect((await ana.delete(`/expenses/${id}`)).status).toBe(403);
    expect((await emir.delete(`/expenses/${id}`)).status).toBe(204);
  });

  it('only the owner does what is reserved for the owner', async () => {
    const before = await snapshot();
    const id = target.groupId;
    const refused = [
      await emir.patch(`/spaces/${id}`, { name: 'Novo ime' }),
      await emir.delete(`/spaces/${id}`, { name: 'Porodica' }),
      await emir.post(`/spaces/${id}/transfer`, { userId: emir.id }),
      await emir.delete(`/spaces/${id}/members/${ana.id}`),
      await emir.get(`/spaces/${id}/invites`),
      await emir.post(`/spaces/${id}/invites`),
      await emir.delete(`/spaces/${id}/invites/${target.inviteId}`),
    ];
    for (const response of refused) {
      expect(response.status).toBe(403);
      expect(response.body).toEqual({ error: 'not_allowed' });
    }
    expect(await snapshot()).toEqual(before);
  });

  it("members see each other's names, but not emails", async () => {
    const [details, list] = [
      await emir.get(`/spaces/${target.groupId}`),
      await emir.get(`/spaces/${target.groupId}/expenses`),
    ];
    expect(details.body.members).toHaveLength(2);
    expect(JSON.stringify([details.body, list.body])).not.toContain('@example.com');
  });
});

describe('tricks', () => {
  it("a user id or author in the request is refused, so nobody can write in someone's name", async () => {
    const row = { ...expenseInput(), createdById: ana.id };
    const spaceId = stranger.privateSpaceId;
    const responses = [
      await stranger.post(`/spaces/${spaceId}/expenses`, { ...SAVE(stranger), rows: [row] }),
      await stranger.post(`/spaces/${spaceId}/expenses`, { ...SAVE(stranger), userId: ana.id }),
      await stranger.patch('/me', { currentSpaceId: spaceId, id: ana.id }),
    ];
    for (const response of responses) expect(response.body).toEqual({ error: 'invalid_input' });
  });

  it('a preview that another person opened is not saved, also when both are in the group', async () => {
    const before = await test.prisma.expense.count({ where: { createdById: { in: [ana.id, emir.id] } } });
    for (const spaceId of [target.groupId, emir.privateSpaceId]) {
      const response = await emir.post(`/spaces/${spaceId}/expenses`, SAVE(ana)); // Ana's page, Emir's login
      expect([response.status, response.body]).toEqual([409, { error: 'other_person' }]);
    }
    // Without the id, for example from an old page, nothing is saved either.
    const old = { ...SAVE(emir), openedBy: undefined };
    expect((await emir.post(`/spaces/${target.groupId}/expenses`, old)).status).toBe(400);
    expect(await test.prisma.expense.count({ where: { createdById: { in: [ana.id, emir.id] } } })).toBe(before);
  });

  it("an expense can't be moved into another space", async () => {
    const { id } = await stranger.addExpense(stranger.privateSpaceId);
    const response = await stranger.patch(`/expenses/${id}`, { ...EDIT, spaceId: target.groupId });
    expect(response.status).toBe(400);
  });

  it("another person's saveKey reveals nothing and doesn't stop a save", async () => {
    const { saveKey } = await test.prisma.expense.findUniqueOrThrow({
      where: { id: target.privateExpenseId },
    });
    const spaceId = stranger.privateSpaceId;
    const response = await stranger.post(`/spaces/${spaceId}/expenses`, {
      ...SAVE(stranger),
      saveKey,
      rows: [expenseInput({ item: 'Moje' })],
    });
    expect(response.status).toBe(201);
    expect(response.body.expenses).toMatchObject([{ item: 'Moje', createdBy: { isMe: true } }]);
  });

  it("the page marker can't be used to look into another space", async () => {
    const after = `2099-01-01_${target.privateExpenseId}`;
    const mine = (await stranger.get(`/spaces/${stranger.privateSpaceId}/expenses`)).body;
    const response = await stranger.get(`/spaces/${stranger.privateSpaceId}/expenses?after=${after}`);
    expect(response.body).toEqual(mine);
  });

  it("an invite can't be cancelled through another group", async () => {
    const ownGroup = await stranger.createGroup();
    const response = await stranger.delete(`/spaces/${ownGroup}/invites/${target.inviteId}`);
    expect(response.status).toBe(404);
    const invite = await test.prisma.invite.findUniqueOrThrow({ where: { id: target.inviteId } });
    expect(invite.revokedAt).toBeNull();
  });

  it('the export contains only my own expenses, and none from a group I left', async () => {
    await emir.addExpense(target.groupId, { item: 'Emirov ručak' });
    const forEmir = (await emir.get('/me/export.csv')).text;
    expect(forEmir).toContain('Emirov ručak');
    for (const item of ['Tajna', 'Zajedničko', 'Stari trošak']) expect(forEmir).not.toContain(item);
    expect((await former.get('/me/export.csv')).text).not.toContain('Stari trošak');
  });

  it("deleting my account leaves everyone else's expenses alone", async () => {
    const leaving = await test.createUser('Odlazi');
    const { token } = await ana.createInvite(target.groupId);
    await leaving.post(`/invites/${token}/accept`);
    const before = await test.prisma.expense.count({
      where: { spaceId: { in: [target.groupId, target.privateSpaceId] } },
    });
    await leaving.addExpense(target.groupId);
    const response = await leaving.delete('/me', { deleteGroupExpenses: true });
    expect(response.status).toBe(204);
    const after = await test.prisma.expense.count({
      where: { spaceId: { in: [target.groupId, target.privateSpaceId] } },
    });
    expect(after).toBe(before);
  });

  it("can't name an owner for a group that isn't mine while deleting my account", async () => {
    const attacker = await test.createUser('Napadač');
    const newOwners = { [target.groupId]: attacker.id };
    const response = await attacker.delete('/me', { deleteGroupExpenses: false, newOwners });
    expect(response.status).toBe(404);
    const group = await test.prisma.space.findUniqueOrThrow({ where: { id: target.groupId } });
    expect(group.ownerId).toBe(ana.id);
  });
});
