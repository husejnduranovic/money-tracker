import { execFileSync } from 'node:child_process';
import { createRequire } from 'node:module';
import path from 'node:path';
import { PrismaPg } from '@prisma/adapter-pg';
import type { TestProject } from 'vitest/node';
import { PrismaClient } from '../../src/generated/prisma/client.js';

/** Before the tests: creates an empty test database and applies all migrations to it. */
export default async function setup(project: TestProject): Promise<void> {
  const testUrl = new URL(project.config.env.DATABASE_URL ?? '');
  const name = testUrl.pathname.slice(1);
  if (!/^\w+_test$/.test(name)) throw new Error('Refusing to reset a database that is not for tests');

  const adminUrl = new URL(testUrl);
  adminUrl.pathname = '/postgres';
  const admin = new PrismaClient({ adapter: new PrismaPg({ connectionString: adminUrl.href }) });
  try {
    await admin.$executeRawUnsafe(`DROP DATABASE IF EXISTS "${name}" WITH (FORCE)`);
    await admin.$executeRawUnsafe(`CREATE DATABASE "${name}"`);
  } finally {
    await admin.$disconnect();
  }

  const packageFile = createRequire(import.meta.url).resolve('prisma/package.json');
  const cli = path.join(path.dirname(packageFile), 'build/index.js');
  execFileSync(process.execPath, [cli, 'migrate', 'deploy'], {
    env: { ...process.env, DATABASE_URL: testUrl.href },
    stdio: 'pipe',
  });
}
