import { Injectable, type CanActivate, type ExecutionContext } from '@nestjs/common';
import type { Request } from 'express';
import { env } from '../env.js';
import { ApiError } from './api-error.js';

/**
 * CSRF protection: a write is accepted only from our own pages. The browser fills in "Origin"
 * itself and other sites can't change it. A write without it is refused too.
 */
@Injectable()
export class OriginGuard implements CanActivate {
  canActivate(context: ExecutionContext): boolean {
    const request = context.switchToHttp().getRequest<Request>();
    if (request.method === 'GET' || request.method === 'HEAD') return true;
    if (request.headers.origin !== env.APP_URL) throw new ApiError('wrong_origin');
    return true;
  }
}
