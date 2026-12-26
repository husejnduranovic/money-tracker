import { Controller, Get, Logger, ServiceUnavailableException } from '@nestjs/common';
import type { Health } from '@money-tracker/shared';
import { Public } from '../auth/session.guard.js';
import { PrismaService } from '../database/prisma.service.js';

@Public()
@Controller('health')
export class HealthController {
  private readonly logger = new Logger(HealthController.name);

  constructor(private readonly prisma: PrismaService) {}

  @Get()
  async check(): Promise<Health> {
    try {
      await this.prisma.$queryRaw`SELECT 1`;
    } catch (error) {
      this.logger.error('The database is not reachable', error);
      throw new ServiceUnavailableException({ api: 'ok', database: 'error' } satisfies Health);
    }
    return { api: 'ok', database: 'ok' };
  }
}
