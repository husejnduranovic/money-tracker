import { Injectable } from '@nestjs/common';
import { PrismaService } from '../database/prisma.service.js';
import { createToken, hashToken } from '../http/secret-token.js';
import { AllowedEmails } from './allowed-emails.js';

const HOUR = 60 * 60 * 1000;
const DAY = 24 * HOUR;
const UNUSED_LIMIT = 30 * DAY;
export const SESSION_MAX_AGE = 180 * DAY;

@Injectable()
export class SessionsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly allowed: AllowedEmails,
  ) {}

  /** Starts a session and returns the token for the cookie. */
  async create(userId: string): Promise<string> {
    const now = Date.now();
    await this.prisma.session.deleteMany({ where: { userId, expiresAt: { lte: new Date(now) } } });
    const token = createToken();
    await this.prisma.session.create({
      data: { userId, tokenHash: hashToken(token), expiresAt: new Date(now + UNUSED_LIMIT) },
    });
    return token;
  }

  /**
   * The user this token belongs to, or null, also when they are no longer on the list of allowed emails.
   * Using a session extends it, up to the maximum age.
   */
  async findUserId(token: string): Promise<string | null> {
    const session = await this.prisma.session.findUnique({ where: { tokenHash: hashToken(token) }, include: { user: { select: { email: true } } } });
    const now = Date.now();
    if (!session || session.expiresAt.getTime() <= now || !this.allowed.has(session.user.email)) return null;
    // Once an hour is enough, so that not every request writes to the database.
    if (now - session.lastUsedAt.getTime() > HOUR) {
      const latest = session.createdAt.getTime() + SESSION_MAX_AGE;
      await this.prisma.session.updateMany({
        where: { id: session.id },
        data: {
          lastUsedAt: new Date(now),
          expiresAt: new Date(Math.min(now + UNUSED_LIMIT, latest)),
        },
      });
    }
    return session.userId;
  }

  async delete(token: string): Promise<void> {
    await this.prisma.session.deleteMany({ where: { tokenHash: hashToken(token) } });
  }
}
