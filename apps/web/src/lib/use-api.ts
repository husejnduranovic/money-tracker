'use client';

import useSWR, { mutate } from 'swr';
import type { z } from 'zod';
import { request } from './api';

/** Loads data and keeps it fresh. A null path loads nothing yet. */
export function useApi<Schema extends z.ZodType>(schema: Schema, path: string | null) {
  return useSWR<z.output<Schema>, unknown>(path, (key: string) => request(schema, key));
}

/** Loads again everything that is shown about a space. */
export async function refreshSpace(spaceId: string): Promise<void> {
  await mutate((key) => typeof key === 'string' && key.startsWith(`/spaces/${spaceId}`));
}

export async function refreshMe(): Promise<void> {
  await mutate('/me');
}
