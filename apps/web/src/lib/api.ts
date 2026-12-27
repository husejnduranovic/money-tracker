import { apiErrorSchema, type ErrorCode } from '@money-tracker/shared';
import type { z } from 'zod';
import { bs } from '@/text/bs';

export type FailureCode = ErrorCode | 'no_connection';

/** A failed request, with a code that has a Bosnian text. */
export class ApiFailure extends Error {
  constructor(readonly code: FailureCode) {
    super(code);
  }
}

export function failureCode(error: unknown): FailureCode {
  return error instanceof ApiFailure ? error.code : 'server_error';
}

export function errorText(error: unknown): string {
  return bs.errors[failureCode(error)];
}

type Method = 'GET' | 'POST' | 'PATCH' | 'DELETE';

const TIMEOUT_MS = 20_000;

async function send(
  method: Method,
  path: string,
  body?: unknown,
  timeoutMs = TIMEOUT_MS,
): Promise<Response> {
  let response: Response;
  try {
    response = await fetch(`/api${path}`, {
      method,
      cache: 'no-store',
      headers: body === undefined ? undefined : { 'Content-Type': 'application/json' },
      body: body === undefined ? undefined : JSON.stringify(body),
      signal: AbortSignal.timeout(timeoutMs),
    });
  } catch {
    throw new ApiFailure('no_connection');
  }
  if (response.ok) return response;
  const error = apiErrorSchema.safeParse(await response.json().catch(() => null));
  throw new ApiFailure(error.success ? error.data.error : 'server_error');
}

/** Sends a request and checks the answer against the shared schema. */
export async function request<Schema extends z.ZodType>(
  schema: Schema,
  path: string,
  method: Method = 'GET',
  body?: unknown,
  timeoutMs?: number,
): Promise<z.output<Schema>> {
  const response = await send(method, path, body, timeoutMs);
  try {
    return schema.parse(await response.json());
  } catch {
    throw new ApiFailure('server_error');
  }
}

/** For requests that answer without content. */
export async function command(path: string, method: Method, body?: unknown): Promise<void> {
  await send(method, path, body);
}
