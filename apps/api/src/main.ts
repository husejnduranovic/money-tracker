import { Logger } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import type { NestExpressApplication } from '@nestjs/platform-express';
import { AppModule } from './app.module.js';
import { configureApp } from './configure-app.js';
import { env } from './env.js';

const app = configureApp(await NestFactory.create<NestExpressApplication>(AppModule));
if (env.ALLOWED_EMAILS.length === 0) new Logger('Login').warn('ALLOWED_EMAILS is empty, so nobody can log in. See .env.example.');
await app.listen(env.API_PORT, env.API_HOST);
