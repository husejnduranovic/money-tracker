import { z } from 'zod';
import { idSchema } from './id.js';
import { MAX_AMOUNT } from './money.js';

/** One line of text: no line breaks or other control characters, no spaces at the ends. */
export function lineOfText(maxLength: number) {
  return z
    .string()
    .trim()
    .min(1)
    .max(maxLength)
    .regex(/^\P{Cc}*$/u);
}

export const groupNameSchema = lineOfText(60);

// What the browser sends. "strictObject" refuses fields we don't expect, such as a user id.
export const groupInputSchema = z.strictObject({ name: groupNameSchema });
/** What can be changed in a space. Only the fields that are sent are changed; null removes a budget or a goal. */
export const spaceChangeSchema = z
  .strictObject({
    /** Only a group has a name. */
    name: groupNameSchema.optional(),
    monthlyBudget: z.int().min(1).max(MAX_AMOUNT).nullable().optional(),
    savingsGoal: z.int().min(1).max(MAX_AMOUNT).nullable().optional(),
  })
  .refine((change) => Object.values(change).some((value) => value !== undefined), 'Nothing to change');
export type SpaceChange = z.infer<typeof spaceChangeSchema>;
export const deleteGroupSchema = z.strictObject({ name: z.string().max(200) });
export const leaveGroupSchema = z.strictObject({ deleteGroup: z.boolean().default(false) });
export const transferGroupSchema = z.strictObject({ userId: idSchema });

// What the API returns.
export const spaceSummarySchema = z.object({
  id: idSchema,
  type: z.enum(['private', 'group']),
  name: z.string().nullable(), // empty for a private space
  isOwner: z.boolean(),
});
export type SpaceSummary = z.infer<typeof spaceSummarySchema>;

export const spaceDetailsSchema = spaceSummarySchema.extend({
  members: z.array(
    z.object({ id: idSchema, name: z.string(), isOwner: z.boolean(), isMe: z.boolean() }),
  ),
});
export type SpaceDetails = z.infer<typeof spaceDetailsSchema>;

export const inviteSchema = z.object({
  id: idSchema,
  createdAt: z.iso.datetime(),
  expiresAt: z.iso.datetime(),
});
export type Invite = z.infer<typeof inviteSchema>;
export const invitesSchema = z.object({ invites: z.array(inviteSchema) });

/** The token is returned only once, when the link is made. The database keeps only its hash. */
export const newInviteSchema = inviteSchema.extend({ token: z.string() });
export type NewInvite = z.infer<typeof newInviteSchema>;

/** 32 random bytes as base64url text. */
export const inviteTokenSchema = z.string().regex(/^[\w-]{43}$/);

export const invitePreviewSchema = z.object({
  spaceId: idSchema,
  groupName: z.string(),
  ownerName: z.string(),
  alreadyMember: z.boolean(),
});
export type InvitePreview = z.infer<typeof invitePreviewSchema>;
