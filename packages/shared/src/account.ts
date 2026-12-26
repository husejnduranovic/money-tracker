import { z } from 'zod';
import { spaceSummarySchema } from './spaces.js';

export const meSchema = z.object({
  id: z.uuid(),
  name: z.string(),
  email: z.string(),
  currentSpaceId: z.uuid(),
  spaces: z.array(spaceSummarySchema), // the private space first, then groups by name
});
export type Me = z.infer<typeof meSchema>;

export const updateMeSchema = z.strictObject({ currentSpaceId: z.uuid() });

export const deleteMeSchema = z.strictObject({
  /** Also delete my expenses in the groups I'm in now. Otherwise they stay without my name. */
  deleteGroupExpenses: z.boolean(),
  /** Group id -> id of the member who takes it over. Without a choice, the longest-standing member does. */
  newOwners: z.record(z.uuid(), z.uuid()).default({}),
});
export type DeleteMe = z.input<typeof deleteMeSchema>;
