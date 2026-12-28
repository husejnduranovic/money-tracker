import { Inject, Injectable, Logger } from '@nestjs/common';
import { APIError } from '@anthropic-ai/sdk';
import {
  addDays,
  adviceSchema,
  applyChoices,
  DAYS_BACK,
  detailsOf,
  expensesOfCut,
  savingsFacts,
  todayInSarajevo,
  type Advice,
  type Choice,
  type Details,
  type Savings,
  type SavingsFacts,
} from '@money-tracker/shared';
import { explainPlan, factsHash } from '../ai/advice.js';
import { AiCallsService } from '../ai/ai-calls.service.js';
import { ANTHROPIC, type AnthropicClient } from '../ai/anthropic.js';
import { ExtractionFailed } from '../ai/extract-text.js';
import { fromDbDate, toDbDate } from '../database/dates.js';
import { PrismaService } from '../database/prisma.service.js';
import { env } from '../env.js';
import { toExpense, withAuthor } from '../expenses/expenses.service.js';
import { ApiError } from '../http/api-error.js';
import { describeSafely } from '../http/error.filter.js';
import { lockAsMember, requireMember } from '../spaces/space-access.js';

const lastDays = (spaceId: string, today: string) => ({ spaceId, date: { gt: toDbDate(addDays(today, -DAYS_BACK)), lte: toDbDate(today) } });

@Injectable()
export class SavingsService {
  private readonly logger = new Logger(SavingsService.name);

  constructor(
    private readonly prisma: PrismaService,
    @Inject(ANTHROPIC) private readonly client: AnthropicClient,
    private readonly calls: AiCallsService,
  ) {}

  /** The goal, everything we counted, and the last explanation if it still fits. No AI is involved. */
  async get(spaceId: string, userId: string): Promise<Savings> {
    const { savingsGoal: goal } = await requireMember(this.prisma, spaceId, userId);
    const facts = await this.facts(spaceId);
    return { goal, facts, advice: await this.savedAdvice(spaceId, factsHash(facts, goal)) };
  }

  /** Exactly the expenses that one suggested cut was counted from. */
  async cut(spaceId: string, userId: string, cutId: string): Promise<Details> {
    const space = await requireMember(this.prisma, spaceId, userId);
    const today = todayInSarajevo();
    const [rows, first] = await Promise.all([
      this.prisma.expense.findMany({ where: lastDays(spaceId, today), orderBy: [{ date: 'asc' }, { id: 'asc' }], include: withAuthor(spaceId) }),
      this.firstDay(spaceId),
    ]);
    const expenses = expensesOfCut({ expenses: rows.map((row) => toExpense(row, space, userId)), first, today }, cutId);
    if (!expenses) throw new ApiError('not_found'); // for example the last coffee was deleted in the meantime
    return detailsOf(expenses, null);
  }

  /**
   * Asks Claude to put the plan into words. The browser sends only how far to go with each cut. The amounts are
   * counted here again from the database, so nobody can have other numbers explained.
   */
  async explain(spaceId: string, userId: string, choices: Choice[]): Promise<Advice> {
    const { savingsGoal: goal } = await requireMember(this.prisma, spaceId, userId);
    const facts = await this.facts(spaceId);
    if (goal === null || facts.status !== 'ready') throw new ApiError('invalid_input');
    const plan = applyChoices(facts.cuts, choices);
    const cuts = plan.cuts.filter(({ saving }) => saving > 0);
    if (cuts.length === 0) throw new ApiError('invalid_input');

    const chosen = cuts.map(({ cut, less }) => ({ id: cut.id, less }));
    const hash = factsHash(facts, goal);
    const saved = await this.savedAdvice(spaceId, hash);
    if (saved && JSON.stringify(saved.choices) === JSON.stringify(chosen)) return saved; // already explained, so it costs nothing

    if (!this.client) throw new ApiError('ai_unavailable');
    const model = env.AI_ADVICE_MODEL;
    let advice: Advice;
    try {
      const words = await explainPlan({
        client: this.client,
        model,
        cuts,
        total: plan.total,
        goal,
        startCall: (maxCost) => this.calls.start(userId, 'advice', model, maxCost),
      });
      advice = { ...words, goal, choices: chosen };
    } catch (error) {
      if (!(error instanceof ExtractionFailed)) throw error;
      if (error.cause) {
        // The number and the request id help to find the reason. The message could quote a name.
        const { status, requestID } = error.cause instanceof APIError ? error.cause : {};
        this.logger.error(`status ${status}, request ${requestID}\n${describeSafely(error.cause)}`);
      }
      throw new ApiError('ai_failed');
    }

    await this.prisma.$transaction(async (tx) => {
      await lockAsMember(tx, spaceId, userId); // they could have left the group while Claude was writing
      const data = { factsHash: hash, tips: advice, createdAt: new Date() };
      await tx.advice.upsert({ where: { spaceId }, create: { spaceId, ...data }, update: data });
    });
    return advice;
  }

  /** Call these only after the membership check. */
  private async facts(spaceId: string): Promise<SavingsFacts> {
    const today = todayInSarajevo();
    const [expenses, first] = await Promise.all([
      this.prisma.expense.findMany({
        where: lastDays(spaceId, today),
        orderBy: [{ date: 'asc' }, { id: 'asc' }], // the same order every time, so the same facts give the same hash
        select: { date: true, category: true, item: true, amount: true },
      }),
      this.firstDay(spaceId),
    ]);
    return savingsFacts({ expenses: expenses.map((one) => ({ ...one, date: fromDbDate(one.date) })), first, today });
  }

  private async firstDay(spaceId: string): Promise<string | null> {
    const { _min } = await this.prisma.expense.aggregate({ where: { spaceId }, _min: { date: true } });
    return _min.date && fromDbDate(_min.date);
  }

  private async savedAdvice(spaceId: string, hash: string): Promise<Advice | null> {
    const saved = await this.prisma.advice.findUnique({ where: { spaceId } });
    if (saved?.factsHash !== hash) return null;
    return adviceSchema.safeParse(saved.tips).data ?? null;
  }
}
