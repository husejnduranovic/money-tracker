import { Injectable } from '@nestjs/common';
import { isUniqueViolation } from '../database/prisma-errors.js';
import { PrismaService } from '../database/prisma.service.js';
import type { GoogleProfile } from './google-login.service.js';

@Injectable()
export class UsersService {
  constructor(private readonly prisma: PrismaService) {}

  /** Finds the user by Google id, or creates them together with their private space. */
  async findOrCreate(profile: GoogleProfile): Promise<string> {
    const existing = await this.refresh(profile);
    if (existing) return existing;
    try {
      return await this.create(profile);
    } catch (error) {
      // Two first logins at the same moment: the other one has just created the user.
      const created = isUniqueViolation(error) ? await this.refresh(profile) : null;
      if (created) return created;
      throw error;
    }
  }

  private async refresh({ sub, email, name }: GoogleProfile): Promise<string | null> {
    const [user] = await this.prisma.user.updateManyAndReturn({
      where: { googleSub: sub },
      data: { email, name },
      select: { id: true },
    });
    return user?.id ?? null;
  }

  private create({ sub, email, name }: GoogleProfile): Promise<string> {
    return this.prisma.$transaction(async (tx) => {
      const user = await tx.user.create({ data: { googleSub: sub, email, name } });
      const space = await tx.space.create({
        data: { type: 'private', ownerId: user.id, members: { create: { userId: user.id } } },
      });
      await tx.user.update({ where: { id: user.id }, data: { currentSpaceId: space.id } });
      return user.id;
    });
  }
}
