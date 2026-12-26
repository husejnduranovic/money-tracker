import { Injectable } from '@nestjs/common';
import type { Invite, InvitePreview, NewInvite, SpaceSummary } from '@money-tracker/shared';
import { PrismaService } from '../database/prisma.service.js';
import type { Invite as InviteRow } from '../generated/prisma/client.js';
import { ApiError } from '../http/api-error.js';
import { createToken, hashToken } from '../http/secret-token.js';
import { lockForChange, lockGroupAsOwner, type Db } from './space-access.js';
import { toSpaceSummary } from './spaces.service.js';

const SEVEN_DAYS = 7 * 24 * 60 * 60 * 1000;

function toInvite({ id, createdAt, expiresAt }: InviteRow): Invite {
  return { id, createdAt: createdAt.toISOString(), expiresAt: expiresAt.toISOString() };
}

/** Invites that still work: not cancelled and not expired. */
function openInvites() {
  return { revokedAt: null, expiresAt: { gt: new Date() } };
}

/** Wrong, expired and cancelled links all get the same answer. */
async function findOpenInvite(db: Db, token: string) {
  const invite = await db.invite.findFirst({
    where: { tokenHash: hashToken(token), ...openInvites(), space: { type: 'group' } },
    include: { space: { include: { owner: { select: { name: true } } } } },
  });
  if (!invite) throw new ApiError('invite_invalid');
  return invite;
}

@Injectable()
export class InvitesService {
  constructor(private readonly prisma: PrismaService) {}

  async list(spaceId: string, userId: string): Promise<Invite[]> {
    return this.prisma.$transaction(async (tx) => {
      await lockGroupAsOwner(tx, spaceId, userId);
      const invites = await tx.invite.findMany({
        where: { spaceId, ...openInvites() },
        orderBy: { createdAt: 'desc' },
      });
      return invites.map(toInvite);
    });
  }

  async create(spaceId: string, userId: string): Promise<NewInvite> {
    return this.prisma.$transaction(async (tx) => {
      await lockGroupAsOwner(tx, spaceId, userId);
      const token = createToken();
      const invite = await tx.invite.create({
        data: {
          spaceId,
          tokenHash: hashToken(token),
          expiresAt: new Date(Date.now() + SEVEN_DAYS),
        },
      });
      return { ...toInvite(invite), token };
    });
  }

  async revoke(spaceId: string, userId: string, inviteId: string): Promise<void> {
    await this.prisma.$transaction(async (tx) => {
      await lockGroupAsOwner(tx, spaceId, userId);
      const { count } = await tx.invite.updateMany({
        where: { id: inviteId, spaceId, revokedAt: null },
        data: { revokedAt: new Date() },
      });
      if (count === 0) throw new ApiError('not_found');
    });
  }

  /** What someone with the link sees before joining. */
  async preview(token: string, userId: string): Promise<InvitePreview> {
    const { space } = await findOpenInvite(this.prisma, token);
    const membership = await this.prisma.spaceMember.findUnique({
      where: { spaceId_userId: { spaceId: space.id, userId } },
    });
    return {
      spaceId: space.id,
      groupName: space.name ?? '',
      ownerName: space.owner.name,
      alreadyMember: membership !== null,
    };
  }

  /** Joins the group. The open space doesn't change, so nothing private lands in the group by accident. */
  async accept(token: string, userId: string): Promise<SpaceSummary> {
    return this.prisma.$transaction(async (tx) => {
      const { spaceId } = await findOpenInvite(tx, token);
      await lockForChange(tx, spaceId);
      const { space } = await findOpenInvite(tx, token); // it may have been cancelled while we waited
      await tx.spaceMember.createMany({ data: { spaceId, userId }, skipDuplicates: true });
      return toSpaceSummary(space, userId);
    });
  }
}
