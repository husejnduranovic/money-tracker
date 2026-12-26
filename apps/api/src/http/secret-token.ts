import { createHash, randomBytes } from 'node:crypto';

/** A random secret nobody can guess, for sessions and invite links: 43 characters. */
export function createToken(): string {
  return randomBytes(32).toString('base64url');
}

/** Only this hash is stored, so a leaked database can't be used to log in or join a group. */
export function hashToken(token: string): string {
  return createHash('sha256').update(token).digest('hex');
}
