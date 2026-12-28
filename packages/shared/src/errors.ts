import { z } from 'zod';

/** Every error the API can return. The web app turns the code into Bosnian text. */
export const errorCodeSchema = z.enum([
  'not_logged_in',
  'wrong_origin', // a write that didn't come from our own site
  'too_many_requests',
  'invalid_input',
  'not_found', // also used when it exists but isn't yours
  'not_allowed', // you can see it, but not change it
  'other_person', // the page was opened by someone else, who was logged in before
  'already_saved', // this saveKey was used for something else
  'private_space', // not possible in a private space
  'owner_must_transfer', // pick a new owner before leaving
  'last_member', // leaving would delete the group, and that wasn't confirmed
  'name_mismatch', // the typed group name is wrong
  'invite_invalid', // wrong, expired or cancelled
  'text_too_long',
  'ai_failed', // the AI gave no usable answer
  'ai_daily_limit', // this user has used up today's AI calls
  'ai_unavailable', // AI is off: no key, or the monthly limit for the whole app is reached
  'server_error',
]);

export type ErrorCode = z.infer<typeof errorCodeSchema>;

/** Why a login with Google didn't work, as it stands in the address after it: "/?prijava=greska". */
export type LoginProblem = 'greska' | 'otkazana' | 'nije-podesena' | 'nije-na-spisku';

export const apiErrorSchema = z.object({ error: errorCodeSchema });
