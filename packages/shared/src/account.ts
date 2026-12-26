import { z } from 'zod';
import { idSchema } from './id.js';
import { spaceSummarySchema } from './spaces.js';

export const meSchema = z.object({
  id: idSchema,
  name: z.string(),
  email: z.string(),
  currentSpaceId: idSchema,
  spaces: z.array(spaceSummarySchema), // the private space first, then groups by name
});
export type Me = z.infer<typeof meSchema>;

export const updateMeSchema = z.strictObject({ currentSpaceId: idSchema });

export const deleteMeSchema = z.strictObject({
  /** Also delete my expenses in the groups I'm in now. Otherwise they stay without my name. */
  deleteGroupExpenses: z.boolean(),
  /** Group id -> id of the member who takes it over. Without a choice, the longest-standing member does. */
  newOwners: z.record(idSchema, idSchema).default({}),
});
export type DeleteMe = z.input<typeof deleteMeSchema>;
