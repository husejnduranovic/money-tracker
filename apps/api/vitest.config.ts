import { existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vitest/config';

const envFile = fileURLToPath(new URL('../../.env', import.meta.url));
if (existsSync(envFile)) process.loadEnvFile(envFile);

// Tests use their own database next to the normal one, so they never touch real data.
const url = new URL(process.env.DATABASE_URL ?? 'postgresql://missing');
url.pathname = '/money_tracker_test';

export default defineConfig({
  test: {
    include: ['test/**/*.test.ts'],
    globalSetup: 'test/setup/database.ts',
    env: {
      DATABASE_URL: url.href,
      APP_URL: 'http://localhost:3000',
      // Not real. Tests never contact Google.
      GOOGLE_CLIENT_ID: 'test-client-id',
      GOOGLE_CLIENT_SECRET: 'test-client-secret',
    },
  },
});
