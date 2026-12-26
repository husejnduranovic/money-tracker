import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { hashToken } from '../src/http/secret-token.js';
import { startApp, type TestApp, type TestUser } from './setup/app.js';

let test: TestApp;
let owner: TestUser;
let guest: TestUser;
let groupId: string;

beforeAll(async () => void (test = await startApp()));
afterAll(() => test.app.close());
beforeEach(async () => {
  owner = await test.createUser('Vlasnik');
  guest = await test.createUser('Gost');
  groupId = await owner.createGroup('Stan');
});

const isMember = async (user: TestUser) =>
  (await test.prisma.spaceMember.count({ where: { spaceId: groupId, userId: user.id } })) === 1;

describe('an invite link', () => {
  it('lets two users share a group', async () => {
    const { token } = await owner.createInvite(groupId);
    expect((await guest.get(`/invites/${token}`)).body).toEqual({
      spaceId: groupId,
      groupName: 'Stan',
      ownerName: 'Vlasnik',
      alreadyMember: false,
    });
    expect(await isMember(guest)).toBe(false); // looking isn't joining

    const accepted = await guest.post(`/invites/${token}/accept`);
    expect(accepted.body).toEqual({ id: groupId, type: 'group', name: 'Stan', isOwner: false });

    await owner.addExpense(groupId, { item: 'Struja', amount: 4820 });
    await guest.addExpense(groupId, { item: 'Hljeb', amount: 200 });
    for (const user of [owner, guest]) {
      const { body } = await user.get(`/spaces/${groupId}/expenses`);
      expect(body.expenses.map(({ item }: { item: string }) => item).sort()).toEqual(['Hljeb', 'Struja']);
      expect((await user.get(`/spaces/${groupId}/summary`)).body.today).toBe(5020);
    }
  });

  it("doesn't switch the open space, so nothing private lands in the group by accident", async () => {
    const { token } = await owner.createInvite(groupId);
    await guest.post(`/invites/${token}/accept`);
    expect(await guest.currentSpaceId()).toBe(guest.privateSpaceId);
  });

  it('can be used twice without harm', async () => {
    const { token } = await owner.createInvite(groupId);
    await guest.post(`/invites/${token}/accept`);
    expect((await guest.post(`/invites/${token}/accept`)).status).toBe(200);
    expect((await guest.get(`/invites/${token}`)).body.alreadyMember).toBe(true);
    expect((await owner.get(`/spaces/${groupId}`)).body.members).toHaveLength(2);
  });

  it('stops working after 7 days', async () => {
    const { id, token } = await owner.createInvite(groupId);
    const invite = await test.prisma.invite.findUniqueOrThrow({ where: { id } });
    const days = (invite.expiresAt.getTime() - Date.now()) / (24 * 60 * 60 * 1000);
    expect(days).toBeCloseTo(7, 1);

    await test.prisma.invite.update({ where: { id }, data: { expiresAt: new Date(Date.now() - 1) } });
    expect((await guest.get(`/invites/${token}`)).body).toEqual({ error: 'invite_invalid' });
    expect((await guest.post(`/invites/${token}/accept`)).body).toEqual({ error: 'invite_invalid' });
    expect(await isMember(guest)).toBe(false);
    expect((await owner.get(`/spaces/${groupId}/invites`)).body).toEqual({ invites: [] });
  });

  it('stops working when cancelled', async () => {
    const { id, token } = await owner.createInvite(groupId);
    expect((await owner.delete(`/spaces/${groupId}/invites/${id}`)).status).toBe(204);
    expect((await guest.post(`/invites/${token}/accept`)).body).toEqual({ error: 'invite_invalid' });
    expect(await isMember(guest)).toBe(false);
  });

  it("can't be guessed or changed", async () => {
    const { token } = await owner.createInvite(groupId);
    const wrong = `${token.slice(0, -2)}${token.endsWith('AA') ? 'BB' : 'AA'}`;
    expect((await guest.get(`/invites/${wrong}`)).body).toEqual({ error: 'invite_invalid' });
    expect((await guest.get('/invites/abc')).body).toEqual({ error: 'invalid_input' });
  });

  it('is stored only as a hash and shown only once', async () => {
    const { id, token } = await owner.createInvite(groupId);
    const invite = await test.prisma.invite.findUniqueOrThrow({ where: { id } });
    expect(invite.tokenHash).toBe(hashToken(token));
    expect(JSON.stringify(invite)).not.toContain(token);
    const { body } = await owner.get(`/spaces/${groupId}/invites`);
    expect(body.invites).toHaveLength(1);
    expect(JSON.stringify(body)).not.toContain(token);
  });

  it('is checked again after waiting, so a link cancelled at that moment lets nobody in', async () => {
    const { id, token } = await owner.createInvite(groupId);
    const response = await test.whileWaiting(
      groupId,
      () => guest.post(`/invites/${token}/accept`),
      (tx) => tx.invite.update({ where: { id }, data: { revokedAt: new Date() } }),
    );
    expect(response.body).toEqual({ error: 'invite_invalid' });
    expect(await isMember(guest)).toBe(false);
  });
});
