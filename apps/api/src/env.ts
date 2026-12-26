import { existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { z } from 'zod';

// Locally the values come from the .env file in the repo root. On a server they are already set.
const envFile = fileURLToPath(new URL('../../../.env', import.meta.url));
if (existsSync(envFile)) process.loadEnvFile(envFile);

/** The address people open. Without https it only works on this computer. */
const appUrlSchema = z
  .url({ protocol: /^https?$/ })
  .refine((text) => {
    const url = new URL(text);
    return url.protocol === 'https:' || ['localhost', '127.0.0.1'].includes(url.hostname);
  })
  .transform((text) => new URL(text).origin);

const envSchema = z.object({
  DATABASE_URL: z.string().min(1),
  API_HOST: z.string().min(1).default('127.0.0.1'),
  API_PORT: z.coerce.number().int().min(1).max(65535).default(4000),
  APP_URL: appUrlSchema.default('http://localhost:3000'),
  // Without these two the app still starts, but nobody can log in.
  GOOGLE_CLIENT_ID: z.string().default(''),
  GOOGLE_CLIENT_SECRET: z.string().default(''),
});

const result = envSchema.safeParse(process.env);
if (!result.success) {
  // Names only, never values: this text can end up in logs.
  const names = result.error.issues.map((issue) => issue.path.join('.')).join(', ');
  throw new Error(`Missing or invalid environment variables: ${names}. See .env.example.`);
}

export const env = result.data;
