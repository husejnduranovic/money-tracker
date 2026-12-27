import { Body, Controller, Get, HttpCode, Param, Post } from '@nestjs/common';
import { askAdviceSchema, idSchema, type Advice, type Savings } from '@money-tracker/shared';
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
