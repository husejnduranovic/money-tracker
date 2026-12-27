import { ApiError } from '../http/api-error.js';
import type { Prisma, Space } from '../generated/prisma/client.js';

// The only place that decides who may enter a space. Every space and expense request goes through it.

/** The database, or a running transaction. */
export type Db = Prisma.TransactionClient;

/** Returns the space if the user is a member. A stranger gets the same answer as for a space that doesn't exist. */
export async function requireMember(db: Db, spaceId: string, userId: string): Promise<Space> {
  const membership = await db.spaceMember.findUnique({
    where: { spaceId_userId: { spaceId, userId } },
    include: { space: true },
  });
  if (!membership) throw new ApiError('not_found');
  return membership.space;
}

/**
 * For saving something in a space. Until the transaction ends, the space can't be deleted
 * and nobody can be removed, so access can't disappear between the check and the save.
 */
export async function lockAsMember(tx: Db, spaceId: string, userId: string): Promise<Space> {
  await tx.$queryRaw`SELECT 1 FROM "Space" WHERE id = ${spaceId}::uuid FOR KEY SHARE`;
  return requireMember(tx, spaceId, userId);
}

/**
 * For changing members, the owner or invites. Such changes to one space happen one at a time.
 * Always lock the space first and only then touch other rows, so requests can't block each other.
 */
export async function lockForChange(tx: Db, spaceId: string): Promise<void> {
  await tx.$queryRaw`SELECT 1 FROM "Space" WHERE id = ${spaceId}::uuid FOR UPDATE`;
}

/** Locks a group for a change by one of its members. A private space can never be changed this way. */
export async function lockGroup(tx: Db, spaceId: string, userId: string): Promise<Space> {
  await lockForChange(tx, spaceId);
  const space = await requireMember(tx, spaceId, userId);
  if (space.type === 'private') throw new ApiError('private_space');
  return space;
}

/** The same, but only for the group's owner. */
export async function lockGroupAsOwner(tx: Db, spaceId: string, userId: string): Promise<Space> {
  const space = await lockGroup(tx, spaceId, userId);
  if (space.ownerId !== userId) throw new ApiError('not_allowed');
  return space;
}

/** For the settings that a private space has too, such as the budget. */
export async function lockAsOwner(tx: Db, spaceId: string, userId: string): Promise<Space> {
  await lockForChange(tx, spaceId);
  const space = await requireMember(tx, spaceId, userId);
  if (space.ownerId !== userId) throw new ApiError('not_allowed');
  return space;
}

/** Everyone, or one user, who has this space open goes back to their private one. */
export async function resetCurrentSpace(tx: Db, spaceId: string, userId?: string): Promise<void> {
  await tx.$executeRaw`
    UPDATE "User" SET "currentSpaceId" = own.id
    FROM "Space" own
    WHERE own."ownerId" = "User".id AND own.type = 'private'
      AND "User"."currentSpaceId" = ${spaceId}::uuid
      AND (${userId ?? null}::uuid IS NULL OR "User".id = ${userId ?? null}::uuid)`;
}

/** Takes a member out of a group. Their expenses stay in it. The space must already be locked. */
export async function removeMember(tx: Db, spaceId: string, userId: string): Promise<void> {
  await tx.spaceMember.delete({ where: { spaceId_userId: { spaceId, userId } } });
  await resetCurrentSpace(tx, spaceId, userId);
}

/** Deletes a group with all its expenses and invites. The space must already be locked. */
export async function deleteGroup(tx: Db, spaceId: string): Promise<void> {
  await resetCurrentSpace(tx, spaceId);
  await tx.space.delete({ where: { id: spaceId } });
}
