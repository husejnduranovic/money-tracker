import { PrismaPg } from '@prisma/adapter-pg';
import { afterAll, beforeAll } from 'vitest';
import { PrismaClient } from '../../src/generated/prisma/client.js';

/**
 * Test files run side by side on one database, but the monthly AI limit is for the whole app. So the files that test
 * it take turns. Call this first in such a file. The lock belongs to one connection, and ends with it.
 */
export function aiTestsTakeTurns(): void {
  let prisma: PrismaClient;
  beforeAll(async () => {
    prisma = new PrismaClient({ adapter: new PrismaPg({ connectionString: process.env.DATABASE_URL, max: 1, idleTimeoutMillis: 0 }) });
    await prisma.$queryRaw`SELECT 1 FROM pg_advisory_lock(20261228)`;
  }, 60_000);
  afterAll(() => prisma.$disconnect());
}
