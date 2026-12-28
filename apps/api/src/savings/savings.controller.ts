import { Body, Controller, Get, HttpCode, Param, Post, Query } from '@nestjs/common';
import { askAdviceSchema, cutFiltersSchema, idSchema, type Advice, type Details, type Savings } from '@money-tracker/shared';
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

  @Post('advice')
  @HttpCode(200)
  explain(
    @UserId() userId: string,
    @Param('id', { schema: idSchema }) spaceId: string,
    @Body({ schema: askAdviceSchema }) { choices }: z.infer<typeof askAdviceSchema>,
  ): Promise<Advice> {
    return this.savings.explain(spaceId, userId, choices);
  }
}
