import type { NestExpressApplication } from '@nestjs/platform-express';
import { requireMockDatabase } from './guard.js';

// "npm run dev:mock": the normal API on a database of its own, where everyone who logs in gets invented expenses.
// Login is the real one with Google. This folder is not part of "npm run build", so it never runs on a server.

requireMockDatabase(process.env); // before anything below connects

const { NestFactory } = await import('@nestjs/core');
const { AppModule } = await import('../src/app.module.js');
const { configureApp } = await import('../src/configure-app.js');
const { env } = await import('../src/env.js');
const { fillAtLogin } = await import('./fill.js');

requireMockDatabase({ DATABASE_URL: env.DATABASE_URL, APP_URL: env.APP_URL }); // what the app really uses

const app = configureApp(await NestFactory.create<NestExpressApplication>(AppModule));
fillAtLogin(app);
await app.listen(env.API_PORT, env.API_HOST);
