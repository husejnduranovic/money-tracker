import { existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { z } from 'zod';
import { models } from './ai/models.js';
import { onlineProblems } from './online.js';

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
  // Who may log in, separated by commas. Empty lets in nobody. See auth/allowed-emails.ts.
  ALLOWED_EMAILS: z
    .string()
    .default('')
    .transform((text) => text.split(/[\s,;]+/).filter(Boolean).map((email) => email.toLowerCase()))
    .pipe(z.array(z.email())),
  // The Google address of the owner of the app, who can mark wrongly read sentences. Without it nobody can.
  OWNER_EMAIL: z.email().or(z.literal('')).default(''),
  // Without the key AI is off, and expenses can still be entered by hand.
  ANTHROPIC_API_KEY: z.string().default(''),
  AI_TEXT_MODEL: z.enum(models).default('claude-haiku-5-5'),
  AI_TEXT_EFFORT: z.enum(['low', 'medium', 'high']).default('low'),
  AI_ADVICE_MODEL: z.enum(models).default('claude-sonnet-5-6'), // for "Naš savjet"
  AI_MAX_TEXT_LENGTH: z.coerce.number().int().min(1).max(20_000).default(1000),
  AI_DAILY_TEXT_LIMIT: z.coerce.number().int().min(0).default(50), // calls per user
  AI_DAILY_ADVICE_LIMIT: z.coerce.number().int().min(0).default(4), // "Naš savjet", calls per user
  AI_MONTHLY_LIMIT_USD: z.coerce.number().int().min(0).default(5), // for the whole app
});

// An empty value, as in .env.example, means "use the default". Otherwise an empty limit would be 0.
const filled = Object.entries(process.env).filter(([, value]) => value !== '');
const result = envSchema.safeParse(Object.fromEntries(filled));
if (!result.success) {
  // Names only, never values: this text can end up in logs.
  const names = [...new Set(result.error.issues.map((issue) => String(issue.path[0])))].join(', ');
  throw new Error(`Missing or invalid environment variables: ${names}. See .env.example.`);
}

const problems = onlineProblems(process.env);
if (problems.length > 0) throw new Error(`The API doesn't start online: ${problems.join('; ')}. See docs/hosting.md.`);

export const env = result.data;
