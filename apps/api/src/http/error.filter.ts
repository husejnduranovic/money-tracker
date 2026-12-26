import { Catch, HttpException, Logger, type ArgumentsHost, type ExceptionFilter } from '@nestjs/common';
import type { ErrorCode } from '@money-tracker/shared';
import type { Response } from 'express';
import { ApiError } from './api-error.js';

const codes: Record<number, ErrorCode> = {
  401: 'not_logged_in',
  403: 'not_allowed',
  404: 'not_found',
  429: 'too_many_requests',
};

function statusOf(exception: unknown): number {
  if (exception instanceof HttpException) return exception.getStatus();
  // Errors from reading the request body, such as broken JSON, only carry a number.
  const status = (exception as { status?: unknown } | null)?.status;
  return typeof status === 'number' && status >= 400 && status < 500 ? status : 500;
}

/** The kind of error and where it happened. Messages are left out, because they can quote expenses. */
export function describeSafely(exception: unknown): string {
  if (!(exception instanceof Error)) return 'Unknown error';
  const code = (exception as { code?: unknown }).code;
  const places = (exception.stack ?? '').split('\n').filter((line) => /^\s+at /.test(line));
  return [`${exception.name}${typeof code === 'string' ? ` (${code})` : ''}`, ...places].join('\n');
}

/** Turns every error into { error: code } and never shows or logs what the user wrote. */
@Catch()
export class ErrorFilter implements ExceptionFilter {
  private readonly logger = new Logger(ErrorFilter.name);

  catch(exception: unknown, host: ArgumentsHost): void {
    const response = host.switchToHttp().getResponse<Response>();
    if (response.headersSent) {
      response.end();
      return;
    }
    const status = statusOf(exception);
    if (exception instanceof ApiError || (exception instanceof HttpException && status >= 500)) {
      response.status(status).json(exception.getResponse());
      return;
    }
    if (status >= 500) this.logger.error(describeSafely(exception));
    const error = codes[status] ?? (status >= 500 ? 'server_error' : 'invalid_input');
    response.status(status).json({ error });
  }
}
