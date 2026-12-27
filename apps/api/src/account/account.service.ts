import { Injectable } from '@nestjs/common';
import { amountToInput, formatDate, type deleteMeSchema, type Me } from '@money-tracker/shared';
import type { z } from 'zod';
import { fromDbDate } from '../database/dates.js';
import { PrismaService } from '../database/prisma.service.js';
import { env } from '../env.js';
import { ApiError } from '../http/api-error.js';
import {
  deleteGroup,
  lockAsMember,
  lockForChange,
  removeMember,
  requireMember,
} from '../spaces/space-access.js';
import { toSpaceSummary } from '../spaces/spaces.service.js';
import { csvText } from '../text/bs.js';
import { toCsv } from './csv.js';

@Injectable()
export class AccountService {
  constructor(private readonly prisma: PrismaService) {}

  async getMe(userId: string): Promise<Me> {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      include: { memberships: { include: { space: true } } },
    });
    const spaces = (user?.memberships ?? []).map(({ space }) => space);
    const own = spaces.find((space) => space.type === 'private');
    if (!user || !own) throw new ApiError('not_logged_in'); // the account was just deleted
    const groups = spaces
      .filter((space) => space.type === 'group')
      .sort((a, b) => (a.name ?? '').localeCompare(b.name ?? '', 'bs') || (a.id < b.id ? -1 : 1));
    const current = spaces.find((space) => space.id === user.currentSpaceId) ?? own;
    return {
      id: user.id,
      name: user.name,
      email: user.email,
      canMarkWrong: env.OWNER_EMAIL !== '' && user.email.toLowerCase() === env.OWNER_EMAIL.toLowerCase(),
      currentSpaceId: current.id,
      spaces: [own, ...groups].map((space) => toSpaceSummary(space, userId)),
    };
  }

  async setCurrentSpace(userId: string, spaceId: string): Promise<Me> {
    await this.prisma.$transaction(async (tx) => {
      await lockAsMember(tx, spaceId, userId);
      await tx.user.update({ where: { id: userId }, data: { currentSpaceId: spaceId } });
    });
    return this.getMe(userId);
  }

  /** Everything private, and the user's own expenses in the groups they are in. */
  async exportCsv(userId: string): Promise<string> {
    const expenses = await this.prisma.expense.findMany({
      where: {
        createdById: userId,
        space: { members: { some: { userId } } },
      },
      include: { space: { select: { type: true, name: true } } },
      orderBy: [{ date: 'asc' }, { id: 'asc' }],
    });
    return toCsv([
      csvText.columns,
      ...expenses.map((expense) => [
        formatDate(fromDbDate(expense.date)),
        expense.space.type === 'private' ? csvText.privateSpace : (expense.space.name ?? ''),
        expense.item,
        csvText.categories[expense.category],
        amountToInput(expense.amount),
        amountToInput(expense.originalAmount),
        csvText.currencies[expense.originalCurrency],
      ]),
    ]);
  }

  /**
   * Deletes the account with everything private. Group expenses stay without a name. If the user
   * asks for it, those are deleted too, in every group: also in the ones they left or were removed
   * from. It is the only change anyone can make in a group they aren't in.
   */
  async deleteMe(
    userId: string,
    options: z.output<typeof deleteMeSchema>,
  ): Promise<void> {
    await this.prisma.$transaction(async (tx) => {
      // Groups first, always in the same order, and the private space last. Other requests also lock
      // a group before anything that belongs to its members, so two requests never block each other.
      // This includes groups the user has left, because their expenses there change as well.
      const toLock = await tx.space.findMany({
        where: {
          OR: [{ members: { some: { userId } } }, { expenses: { some: { createdById: userId } } }],
        },
        orderBy: [{ type: 'desc' }, { id: 'asc' }],
        select: { id: true },
      });
      for (const { id } of toLock) await lockForChange(tx, id);

      // Read again: something may have changed while we waited.
      const spaces = await tx.space.findMany({
        where: { id: { in: toLock.map(({ id }) => id) }, members: { some: { userId } } },
        include: { members: { orderBy: [{ joinedAt: 'asc' }, { userId: 'asc' }] } },
      });
      const groups = spaces.filter((space) => space.type === 'group');
      const ownedGroupIds = new Set(groups.filter((g) => g.ownerId === userId).map((g) => g.id));
      if (Object.keys(options.newOwners).some((id) => !ownedGroupIds.has(id))) {
        throw new ApiError('not_found');
      }

      if (options.deleteGroupExpenses) {
        await tx.expense.deleteMany({ where: { createdById: userId, space: { type: 'group' } } });
        // An explanation of the plan can still name one of these expenses.
        await tx.advice.deleteMany({ where: { spaceId: { in: toLock.map(({ id }) => id) } } });
      }
      for (const group of groups) {
        const others = group.members.filter((member) => member.userId !== userId);
        const picked = options.newOwners[group.id];
        if (picked === userId) throw new ApiError('invalid_input');
        // Checked first: a group that was promised to someone is never deleted because they just left.
        if (picked) await requireMember(tx, group.id, picked);
        const newOwnerId = picked ?? others[0]?.userId; // others[0] is the longest-standing member
        if (!newOwnerId) {
          // The user must have seen the warning. They may have become the last member just now.
          if (!options.groupsToDelete.includes(group.id)) throw new ApiError('last_member');
          await deleteGroup(tx, group.id);
          continue;
        }
        if (group.ownerId === userId) {
          await tx.space.update({ where: { id: group.id }, data: { ownerId: newOwnerId } });
        }
        await removeMember(tx, group.id, userId);
      }
      await tx.space.deleteMany({ where: { ownerId: userId, type: 'private' } });
      await tx.user.delete({ where: { id: userId } }); // sessions go with it
    });
  }
}
