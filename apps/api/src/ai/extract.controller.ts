import { Body, Controller, HttpCode, Post } from '@nestjs/common';
import { extractTextSchema, type ExtractText, type Suggestions } from '@money-tracker/shared';
import { UserId } from '../auth/session.guard.js';
import { ExtractService } from './extract.service.js';

/** Suggestions for the preview. These endpoints never save an expense. */
@Controller('extract')
export class ExtractController {
  constructor(private readonly extract: ExtractService) {}

  @Post('text')
  @HttpCode(200)
  async text(
    @UserId() userId: string,
    @Body({ schema: extractTextSchema }) { text }: ExtractText,
  ): Promise<Suggestions> {
    return { expenses: await this.extract.fromText(userId, text) };
  }
}
