// Creates .env for local development, with a random database password.
// An existing .env is never changed.
import { randomBytes } from 'node:crypto';
import { existsSync, writeFileSync } from 'node:fs';

const envFile = new URL('../.env', import.meta.url);

if (existsSync(envFile)) {
  console.log('.env already exists, nothing changed.');
} else {
  const password = randomBytes(24).toString('hex');
  writeFileSync(
    envFile,
    [
      `POSTGRES_PASSWORD=${password}`,
      `DATABASE_URL=postgresql://money_tracker:${password}@127.0.0.1:5432/money_tracker`,
      'API_HOST=127.0.0.1',
      'API_PORT=4000',
      'API_URL=http://127.0.0.1:4000',
      'APP_URL=http://localhost:3000',
      'GOOGLE_CLIENT_ID=',
      'GOOGLE_CLIENT_SECRET=',
      'ALLOWED_EMAILS=',
      'ANTHROPIC_API_KEY=',
      '',
    ].join('\n'),
  );
  console.log('.env created. Write your Google address in ALLOWED_EMAILS, otherwise nobody can log in.');
}
