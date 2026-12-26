import { Body, Controller, Delete, Get, HttpCode, Patch, Res } from '@nestjs/common';
import { deleteMeSchema, todayInSarajevo, updateMeSchema, type Me } from '@money-tracker/shared';
import type { Response } from 'express';
import type { z } from 'zod';
import { SESSION_COOKIE, UserId } from '../auth/session.guard.js';
import { cookieOptions } from '../http/cookies.js';
import { AccountService } from './account.service.js';

@Controller('me')
export class AccountController {
  constructor(private readonly account: AccountService) {}

  @Get()
  getMe(@UserId() userId: string): Promise<Me> {
    return this.account.getMe(userId);
  }

  @Patch()
  setCurrentSpace(
    @UserId() userId: string,
    @Body({ schema: updateMeSchema }) body: z.infer<typeof updateMeSchema>,
  ): Promise<Me> {
    return this.account.setCurrentSpace(userId, body.currentSpaceId);
  }

  @Delete()
  @HttpCode(204)
  async deleteMe(
    @UserId() userId: string,
    @Body({ schema: deleteMeSchema }) body: z.output<typeof deleteMeSchema>,
    @Res({ passthrough: true }) response: Response,
  ): Promise<void> {
    await this.account.deleteMe(userId, body);
    response.clearCookie(SESSION_COOKIE, cookieOptions);
  }

  @Get('export.csv')
  async exportCsv(@UserId() userId: string, @Res() response: Response): Promise<void> {
    const csv = await this.account.exportCsv(userId);
    response
      .type('text/csv; charset=utf-8')
      .attachment(`troskovi-${todayInSarajevo()}.csv`)
      .send(csv);
  }
}
