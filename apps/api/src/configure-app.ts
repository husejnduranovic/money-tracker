import { StandardSchemaValidationPipe } from '@nestjs/common';
import type { NestExpressApplication } from '@nestjs/platform-express';
import type { NextFunction, Request, Response } from 'express';
import { ApiError } from './http/api-error.js';
import { ErrorFilter } from './http/error.filter.js';

/** Settings shared by the real app and the tests, so tests see the same behaviour. */
export function configureApp(app: NestExpressApplication): NestExpressApplication {
  app.setGlobalPrefix('api');
  app.enableShutdownHooks();
  app.disable('x-powered-by');
  // The web app runs on this computer and passes on the visitor's address.
  // To check in phase 2: the host in front must set X-Forwarded-For itself, or it can be faked.
  app.set('trust proxy', 'loopback');
  app.use((_request: Request, response: Response, next: NextFunction) => {
    response.setHeader('Cache-Control', 'no-store'); // private data stays out of every cache
    next();
  });
  // Checks everything declared as @Body({ schema }), @Query({ schema }) or @Param('id', { schema }).
  app.useGlobalPipes(
    new StandardSchemaValidationPipe({ exceptionFactory: () => new ApiError('invalid_input') }),
  );
  app.useGlobalFilters(new ErrorFilter());
  return app;
}
