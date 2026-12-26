import type { CookieOptions, Request } from 'express';
import { env } from '../env.js';

/** Reads one cookie. Ours contain only base64url characters, so nothing needs decoding. */
export function readCookie(request: Request, name: string): string | undefined {
  const pairs = (request.headers.cookie ?? '').split(';').map((pair) => pair.trim());
  return pairs.find((pair) => pair.startsWith(`${name}=`))?.slice(name.length + 1);
}

/** Scripts can't read the cookie, and other sites can't send it with a write. */
export const cookieOptions = {
  httpOnly: true,
  secure: env.APP_URL.startsWith('https:'), // plain http is possible only on this computer
  sameSite: 'lax',
} satisfies CookieOptions;
