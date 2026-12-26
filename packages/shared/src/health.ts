import { z } from 'zod';

/** What GET /api/health returns, both when everything works (200) and when it doesn't (503). */
export const healthSchema = z.object({
  api: z.literal('ok'),
  database: z.enum(['ok', 'error']),
});

export type Health = z.infer<typeof healthSchema>;
