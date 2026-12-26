import type { INestApplication } from '@nestjs/common';

/** Settings shared by the real app and the tests, so tests see the same behaviour. */
export function configureApp<T extends INestApplication>(app: T): T {
  app.setGlobalPrefix('api');
  app.enableShutdownHooks();
  return app;
}
