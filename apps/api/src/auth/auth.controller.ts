import { Controller, Get, HttpCode, Logger, Post, Query, Req, Res } from '@nestjs/common';
import { Throttle } from '@nestjs/throttler';
import type { LoginProblem } from '@money-tracker/shared';
import type { Request, Response } from 'express';
import { AuthorizationResponseError } from 'openid-client';
import { z } from 'zod';
import { env } from '../env.js';
import { cookieOptions, readCookie } from '../http/cookies.js';
import { describeSafely } from '../http/error.filter.js';
import { AllowedEmails } from './allowed-emails.js';
import { GoogleLoginService } from './google-login.service.js';
import { Public, SESSION_COOKIE } from './session.guard.js';
import { SESSION_MAX_AGE, SessionsService } from './sessions.service.js';
import { UsersService } from './users.service.js';

const LOGIN_COOKIE = 'login';
const loginCookieOptions = { ...cookieOptions, path: '/api/auth/google' };
const TEN_MINUTES = 10 * 60 * 1000;

const startQuerySchema = z.object({ returnTo: z.string().optional() });

const loginCookieSchema = z.object({
  state: z.string().min(1),
  nonce: z.string().min(1),
  codeVerifier: z.string().min(1),
  returnTo: z.string(),
});

/** After login people go home or back to their invite. Any other address is ignored. */
function safeReturnTo(path: string | undefined): string {
  return path && /^\/poziv\/[\w-]{43}$/.test(path) ? path : '/';
}

function readLoginCookie(request: Request) {
  try {
    const text = Buffer.from(readCookie(request, LOGIN_COOKIE) ?? '', 'base64url').toString();
    return loginCookieSchema.parse(JSON.parse(text));
  } catch {
    return null;
  }
}

@Public()
@Controller('auth')
export class AuthController {
  private readonly logger = new Logger(AuthController.name);

  constructor(
    private readonly allowed: AllowedEmails,
    private readonly google: GoogleLoginService,
    private readonly users: UsersService,
    private readonly sessions: SessionsService,
  ) {}

  @Throttle({ default: { limit: 30, ttl: 60_000 } })
  @Get('google')
  async start(
    @Query({ schema: startQuerySchema }) query: z.infer<typeof startQuerySchema>,
    @Res() response: Response,
  ): Promise<void> {
    if (!this.google.isConfigured) return this.fail(response, 'nije-podesena');
    try {
      const { url, checks } = await this.google.start();
      const value = JSON.stringify({ ...checks, returnTo: safeReturnTo(query.returnTo) });
      response.cookie(LOGIN_COOKIE, Buffer.from(value).toString('base64url'), {
        ...loginCookieOptions,
        maxAge: TEN_MINUTES,
      });
      response.redirect(url);
    } catch (error) {
      this.logger.error(`Login could not start: ${describeSafely(error)}`);
      this.fail(response, 'greska');
    }
  }

  @Throttle({ default: { limit: 30, ttl: 60_000 } })
  @Get('google/callback')
  async callback(@Req() request: Request, @Res() response: Response): Promise<void> {
    const login = readLoginCookie(request);
    response.clearCookie(LOGIN_COOKIE, loginCookieOptions); // the codes work only once
    if (!login) return this.fail(response, 'greska');
    try {
      const query = new URL(request.originalUrl, env.APP_URL).search;
      const profile = await this.google.finish(query, login);
      // Before anything is written, so nothing about a stranger is stored or logged.
      if (!this.allowed.has(profile.email)) return this.fail(response, 'nije-na-spisku');
      const userId = await this.users.findOrCreate(profile);
      const oldToken = readCookie(request, SESSION_COOKIE);
      if (oldToken) await this.sessions.delete(oldToken);
      response.cookie(SESSION_COOKIE, await this.sessions.create(userId), {
        ...cookieOptions,
        maxAge: SESSION_MAX_AGE,
      });
      response.redirect(`${env.APP_URL}${safeReturnTo(login.returnTo)}`);
    } catch (error) {
      if (error instanceof AuthorizationResponseError && error.error === 'access_denied') {
        return this.fail(response, 'otkazana');
      }
      this.logger.warn(`Login failed: ${describeSafely(error)}`);
      this.fail(response, 'greska');
    }
  }

  @Post('logout')
  @HttpCode(204)
  async logout(
    @Req() request: Request,
    @Res({ passthrough: true }) response: Response,
  ): Promise<void> {
    const token = readCookie(request, SESSION_COOKIE);
    if (token) await this.sessions.delete(token);
    response.clearCookie(SESSION_COOKIE, cookieOptions);
  }

  /** Back to the landing page, which explains the reason in Bosnian. */
  private fail(response: Response, reason: LoginProblem): void {
    response.redirect(`${env.APP_URL}/?prijava=${reason}`);
  }
}
