import { Module } from '@nestjs/common';
import { AiModule } from '../ai/ai.module.js';
import { SavingsController } from './savings.controller.js';
import { SavingsService } from './savings.service.js';

@Module({ imports: [AiModule], controllers: [SavingsController], providers: [SavingsService] })
export class SavingsModule {}
