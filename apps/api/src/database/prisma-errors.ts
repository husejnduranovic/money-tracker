import { Prisma } from '../generated/prisma/client.js';

/** True when a row with the same unique value already exists. */
export function isUniqueViolation(error: unknown): boolean {
  return error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002';
}
