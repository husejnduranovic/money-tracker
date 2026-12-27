import { Injectable } from '@nestjs/common';
import type { SpaceChange, SpaceDetails, SpaceSummary } from '@money-tracker/shared';
import { PrismaService } from '../database/prisma.service.js';
import type { Space } from '../generated/prisma/client.js';
import { ApiError } from '../http/api-error.js';
import {
  deleteGroup,
  lockAsOwner,
  lockGroup,
  lockGroupAsOwner,
  removeMember,
  requireMember,
} from './space-access.js';

export function toSpaceSummary(space: Space, userId: string): SpaceSummary {
  const { id, type, name, ownerId } = space;
  return { id, type, name, isOwner: ownerId === userId };
}

@Injectable()
export class SpacesService {
  constructor(private readonly prisma: PrismaService) {}

  async createGroup(userId: string, name: string): Promise<SpaceSummary> {
    const space = await this.prisma.space.create({
      data: { type: 'group', name, ownerId: userId, members: { create: { userId } } },
    });
    return toSpaceSummary(space, userId);
  }

  async get(spaceId: string, userId: string): Promise<SpaceDetails> {
    const space = await requireMember(this.prisma, spaceId, userId);
    const members = await this.prisma.spaceMember.findMany({
      where: { spaceId },
      orderBy: [{ joinedAt: 'asc' }, { userId: 'asc' }],
      select: { user: { select: { id: true, name: true } } }, // no emails: members see only names
    });
    return {
      ...toSpaceSummary(space, userId),
      members: members.map(({ user }) => ({
        ...user,
        isOwner: user.id === space.ownerId,
        isMe: user.id === userId,
      })),
    };
  }

  /** The name of a group, and the budget and savings goal of any space. Only the owner can change them; members see them. */
  async change(spaceId: string, userId: string, { name, monthlyBudget, savingsGoal }: SpaceChange): Promise<SpaceSummary> {
    return this.prisma.$transaction(async (tx) => {
      if (name === undefined) await lockAsOwner(tx, spaceId, userId);
      else await lockGroupAsOwner(tx, spaceId, userId); // a private space has no name
      const space = await tx.space.update({ where: { id: spaceId }, data: { name, monthlyBudget, savingsGoal } }); // Prisma leaves out what is undefined
      return toSpaceSummary(space, userId);
    });
  }

  /** The owner must type the group's name, because everyone's expenses in it are deleted. */
  async delete(spaceId: string, userId: string, typedName: string): Promise<void> {
    await this.prisma.$transaction(async (tx) => {
      const space = await lockGroupAsOwner(tx, spaceId, userId);
      if (typedName.trim() !== space.name) throw new ApiError('name_mismatch');
      await deleteGroup(tx, spaceId);
    });
  }

  /** The owner can leave only as the last member, and then the group is deleted. */
  async leave(spaceId: string, userId: string, mayDeleteGroup: boolean): Promise<void> {
    await this.prisma.$transaction(async (tx) => {
      const space = await lockGroup(tx, spaceId, userId);
      if (space.ownerId !== userId) return removeMember(tx, spaceId, userId);
      const memberCount = await tx.spaceMember.count({ where: { spaceId } });
      if (memberCount > 1) throw new ApiError('owner_must_transfer');
      if (!mayDeleteGroup) throw new ApiError('last_member');
      await deleteGroup(tx, spaceId);
    });
  }

  async transfer(spaceId: string, userId: string, newOwnerId: string): Promise<void> {
    await this.prisma.$transaction(async (tx) => {
      await lockGroupAsOwner(tx, spaceId, userId);
      await requireMember(tx, spaceId, newOwnerId); // an owner is always also a member
      await tx.space.update({ where: { id: spaceId }, data: { ownerId: newOwnerId } });
    });
  }

  /** Also cancels open invite links, so the removed person can't come straight back. */
  async removeMember(spaceId: string, userId: string, memberId: string): Promise<void> {
    await this.prisma.$transaction(async (tx) => {
      await lockGroupAsOwner(tx, spaceId, userId);
      if (memberId === userId) throw new ApiError('owner_must_transfer');
      await requireMember(tx, spaceId, memberId);
      await removeMember(tx, spaceId, memberId);
      await tx.invite.updateMany({
        where: { spaceId, revokedAt: null },
        data: { revokedAt: new Date() },
      });
    });
  }
}
