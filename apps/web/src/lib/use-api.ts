'use client';

import useSWR, { mutate, type SWRConfiguration } from 'swr';
import type { z } from 'zod';
import { request } from './api';

/** Loads data and keeps it fresh. A null path loads nothing yet. */
export function useApi<Schema extends z.ZodType>(schema: Schema, path: string | null, options?: SWRConfiguration<z.output<Schema>, unknown>) {
  return useSWR<z.output<Schema>, unknown>(path, (key: string) => request(schema, key), options);
}

const lists = new Set<{ spaceId: string; reload: () => void }>();
/** A list that loads page by page isn't found by its address, so it says here how it loads again. */
export function onRefresh(spaceId: string, reload: () => void): () => void {
  const list = { spaceId, reload };
  lists.add(list);
  return () => void lists.delete(list);
}

/** Loads again everything that is shown about a space. */
export async function refreshSpace(spaceId: string): Promise<void> {
  for (const list of lists) if (list.spaceId === spaceId) list.reload();
  await mutate((key) => typeof key === 'string' && key.startsWith(`/spaces/${spaceId}`));
}

export async function refreshMe(): Promise<void> {
  await mutate('/me');
}
