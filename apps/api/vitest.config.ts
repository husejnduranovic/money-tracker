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
      ALLOWED_EMAILS: '', // each test fills its own list, see test/setup/app.ts
      OWNER_EMAIL: 'Vlasnik@example.com',
      // Not real either. Tests use a stand-in for Claude, see test/setup/app.ts.
      ANTHROPIC_API_KEY: 'test-key',
      AI_TEXT_MODEL: 'claude-haiku-5-5',
      AI_TEXT_EFFORT: 'low',
      AI_ADVICE_MODEL: 'claude-haiku-5-5',
      AI_MAX_TEXT_LENGTH: '200',
      AI_DAILY_TEXT_LIMIT: '5',
      AI_MONTHLY_LIMIT_USD: '1',
    },
  },
});
