import { healthSchema, type Health } from '@money-tracker/shared';

/** Asks the API how it is. Returns null when the API can't be reached. */
export async function loadHealth(): Promise<Health | null> {
  try {
    const response = await fetch('/api/health', {
      cache: 'no-store',
      signal: AbortSignal.timeout(10_000),
    });
    // The API also sends a valid answer with status 503, when only the database is down.
    return healthSchema.parse(await response.json());
  } catch {
    return null;
  }
}
