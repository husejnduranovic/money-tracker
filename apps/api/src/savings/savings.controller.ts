import { Controller, Get, HttpCode, Param, Post, Query } from '@nestjs/common';
import { cutFiltersSchema, idSchema, type Details, type Savings, type WrittenAdvice } from '@money-tracker/shared';
import type { z } from 'zod';
import { UserId } from '../auth/session.guard.js';
import { SavingsService } from './savings.service.js';

@Controller('spaces/:id')
export class SavingsController {
  constructor(private readonly savings: SavingsService) {}

  @Get('savings')
  get(@UserId() userId: string, @Param('id', { schema: idSchema }) spaceId: string): Promise<Savings> {
    return this.savings.get(spaceId, userId);
  }

  /** The expenses behind one suggested cut. */
  @Get('savings/cut')
  cut(@UserId() userId: string, @Param('id', { schema: idSchema }) spaceId: string, @Query({ schema: cutFiltersSchema }) { id }: z.infer<typeof cutFiltersSchema>): Promise<Details> {
    return this.savings.cut(spaceId, userId, id);
  }

  /** The page sends this when it opens and a week has passed. It takes nothing from the browser, so it has no body. */
  @Post('advice')
  @HttpCode(200)
  async advice(@UserId() userId: string, @Param('id', { schema: idSchema }) spaceId: string): Promise<WrittenAdvice> {
    return { advice: await this.savings.write(spaceId, userId) };
  }
}
