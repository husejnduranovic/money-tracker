import {
  createParamDecorator,
  Injectable,
  SetMetadata,
  type CanActivate,
  type ExecutionContext,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import type { Request } from 'express';
import { ApiError } from '../http/api-error.js';
import { readCookie } from '../http/cookies.js';
import { SessionsService } from './sessions.service.js';

export const SESSION_COOKIE = 'session';
const IS_PUBLIC = 'isPublic';

type RequestWithUser = Request & { userId?: string };

/** Marks an endpoint that works without login. Everything else needs a session. */
export const Public = () => SetMetadata(IS_PUBLIC, true);

/** The logged-in user's id. It comes only from the session, never from what the browser sends. */
export const UserId = createParamDecorator((_data: unknown, context: ExecutionContext): string => {
  const { userId } = context.switchToHttp().getRequest<RequestWithUser>();
  if (!userId) throw new ApiError('not_logged_in');
  return userId;
});

@Injectable()
export class SessionGuard implements CanActivate {
  constructor(
    private readonly reflector: Reflector,
    private readonly sessions: SessionsService,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const targets = [context.getHandler(), context.getClass()];
    if (this.reflector.getAllAndOverride<boolean>(IS_PUBLIC, targets)) return true;
    const request = context.switchToHttp().getRequest<RequestWithUser>();
    const token = readCookie(request, SESSION_COOKIE);
    const userId = token ? await this.sessions.findUserId(token) : null;
    if (!userId) throw new ApiError('not_logged_in');
    request.userId = userId;
    return true;
  }
}
