import { Inject, Injectable, Logger } from '@nestjs/common';
import { APIError } from '@anthropic-ai/sdk';
import { todayInSarajevo, type SuggestedExpense } from '@money-tracker/shared';
import { env } from '../env.js';
import { ApiError } from '../http/api-error.js';
import { describeSafely } from '../http/error.filter.js';
import { AiCallsService } from './ai-calls.service.js';
import { ANTHROPIC, type AnthropicClient } from './anthropic.js';
import { ExtractionFailed, extractText } from './extract-text.js';

@Injectable()
export class ExtractService {
  private readonly logger = new Logger(ExtractService.name);

  constructor(
    @Inject(ANTHROPIC) private readonly client: AnthropicClient,
    private readonly calls: AiCallsService,
  ) {}

  /** Suggests expenses for a message. Saves nothing except one line per call in the log of AI calls. */
  async fromText(userId: string, text: string): Promise<SuggestedExpense[]> {
    if (!this.client) throw new ApiError('ai_unavailable');
    if (text.length > env.AI_MAX_TEXT_LENGTH) throw new ApiError('text_too_long');
    const model = env.AI_TEXT_MODEL;
    try {
      return await extractText({
        client: this.client,
        model,
        effort: env.AI_TEXT_EFFORT,
        text,
        today: todayInSarajevo(),
        startCall: (maxCost) => this.calls.start(userId, 'text', model, maxCost),
      });
    } catch (error) {
      if (!(error instanceof ExtractionFailed)) throw error;
      if (error.cause) {
        // The number and the request id help to find the reason. The message could quote the user.
        const { status, requestID } = error.cause instanceof APIError ? error.cause : {};
        this.logger.error(`status ${status}, request ${requestID}\n${describeSafely(error.cause)}`);
      }
      throw new ApiError('ai_failed');
    }
  }
}
