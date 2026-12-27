import { Injectable } from '@nestjs/common';
import { monthOf, startOfDayInSarajevo, todayInSarajevo } from '@money-tracker/shared';
import { PrismaService } from '../database/prisma.service.js';
import { env } from '../env.js';
import type { AiFeature } from '../generated/prisma/client.js';
import { ApiError } from '../http/api-error.js';
import type { CallReport } from './extract-text.js';

const dailyLimits: Partial<Record<AiFeature, number>> = {
  text: env.AI_DAILY_TEXT_LIMIT,
  advice: 4, // calls, so two tries with a correction each. After the first explanation that could be shown there is no other that day.
};
/** Only one explanation of a savings plan per day. One that is still being written counts too. */
const ONE_A_DAY: readonly AiFeature[] = ['advice'];

/** Any fixed number. Whoever holds this lock is the only one checking the limits. */
const LIMITS_LOCK = 20_261_227;

/** Limits and the log of AI calls. Every call to a model must go through here. */
@Injectable()
export class AiCallsService {
  constructor(private readonly prisma: PrismaService) {}

  /**
   * Checks both limits and writes the call down before it is made, with the most it can cost.
   * So calls that are still running count too, and many at once can't pass the limit together.
   */
  async start(
    userId: string,
    feature: AiFeature,
    model: string,
    maxCostMicroUsd: number,
  ): Promise<(report: CallReport) => Promise<void>> {
    const today = todayInSarajevo();
    const { id } = await this.prisma.$transaction(async (tx) => {
      await tx.$executeRaw`SELECT pg_advisory_xact_lock(${LIMITS_LOCK}::bigint)`;
      const ofToday = { userId, feature, createdAt: { gte: startOfDayInSarajevo(today) } };
      const usedToday = await tx.aiCall.count({ where: ofToday });
      if (usedToday >= (dailyLimits[feature] ?? 0)) throw new ApiError('ai_daily_limit');
      if (ONE_A_DAY.includes(feature) && (await tx.aiCall.count({ where: { ...ofToday, result: { in: ['ok', 'started'] } } })) > 0) {
        throw new ApiError('ai_daily_limit');
      }
      const { _sum: month } = await tx.aiCall.aggregate({
        where: { createdAt: { gte: startOfDayInSarajevo(`${monthOf(today)}-01`) } },
        _sum: { costMicroUsd: true },
      });
      const spent = month.costMicroUsd ?? 0;
      if (spent + maxCostMicroUsd > env.AI_MONTHLY_LIMIT_USD * 1_000_000) {
        throw new ApiError('ai_unavailable');
      }
      return tx.aiCall.create({
        data: { userId, feature, model, costMicroUsd: maxCostMicroUsd },
        select: { id: true },
      });
    });
    return async ({ costMicroUsd, ...report }) => {
      await this.prisma.aiCall.update({
        where: { id },
        // Without a known cost, the highest possible one stays.
        data: { ...report, costMicroUsd: costMicroUsd ?? undefined },
      });
    };
  }
}
