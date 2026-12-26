import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module.js';
import { configureApp } from './configure-app.js';
import { env } from './env.js';

const app = configureApp(await NestFactory.create(AppModule));
await app.listen(env.API_PORT, env.API_HOST);
