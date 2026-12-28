import { isIP } from 'node:net';
import { Injectable } from '@nestjs/common';
import { ThrottlerGuard } from '@nestjs/throttler';
import type { Request } from 'express';
import { isOnline } from '../online.js';

/**
 * Whose requests are counted together. Online every request comes from our own web app, so its address would be the
 * same for everybody. Railway writes the visitor's address into X-Real-IP and replaces what a visitor sends there.
 * The API itself has no public address, so nobody can get around that. Locally the header could be made up, so it isn't read.
 */
export function visitorAddress(request: Pick<Request, 'headers' | 'ip'>, online: boolean): string {
  const real = request.headers['x-real-ip'];
  return online && typeof real === 'string' && isIP(real) !== 0 ? real : (request.ip ?? '');
}

@Injectable()
export class AddressGuard extends ThrottlerGuard {
  protected override getTracker(request: Record<string, unknown>): Promise<string> {
    return Promise.resolve(visitorAddress(request as unknown as Request, isOnline(process.env)));
  }
}
