import { Module } from '@nestjs/common';
import { AiCallsService } from './ai-calls.service.js';
import { ANTHROPIC, createAnthropic } from './anthropic.js';
import { ExtractController } from './extract.controller.js';
import { ExtractService } from './extract.service.js';

@Module({
  controllers: [ExtractController],
  providers: [AiCallsService, ExtractService, { provide: ANTHROPIC, useFactory: createAnthropic }],
  exports: [AiCallsService, ANTHROPIC],
})
export class AiModule {}
