import { Inject, Injectable, Logger } from '@nestjs/common';
import { APIError } from '@anthropic-ai/sdk';
import {
  addDays,
  adviceSchema,
  countDays,
  DAYS_BACK,
  detailsOf,
  expensesOfCut,
  firstSuggestions,
  savingsFacts,
  todayInSarajevo,
  type Advice,
  type Details,
  type PlannedCut,
  type Savings,
  type SavingsFacts,
} from '@money-tracker/shared';
import { adviceHash, hasSameAmounts, writeAdvice, writtenFrom, writtenFromSchema } from '../ai/advice.js';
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

/** Stands in place of the hash while the advice is being written, and stays there when that failed. */
const UNWRITTEN = '';
const DAYS_BETWEEN = 7;
/** The next advice comes on the same day of the next week. After a failed try, the next day. */
const isDueAfter = ({ createdAt, factsHash }: { createdAt: Date; factsHash: string }) =>
  countDays(todayInSarajevo(createdAt), todayInSarajevo()) > (factsHash === UNWRITTEN ? 1 : DAYS_BETWEEN);

const lastDays = (spaceId: string, today: string) => ({ spaceId, date: { gt: toDbDate(addDays(today, -DAYS_BACK)), lte: toDbDate(today) } });

@Injectable()
export class SavingsService {
  private readonly logger = new Logger(SavingsService.name);

  constructor(
    private readonly prisma: PrismaService,
    @Inject(ANTHROPIC) private readonly client: AnthropicClient,
    private readonly calls: AiCallsService,
  ) {}

  /** The goal, everything we counted, and the last advice if it still fits. No AI is involved. */
  async get(spaceId: string, userId: string): Promise<Savings> {
    const { savingsGoal: goal } = await requireMember(this.prisma, spaceId, userId);
    const facts = await this.facts(spaceId);
    const suggestions = facts.status === 'ready' ? firstSuggestions(facts.cuts, goal) : [];
    const { advice, isDue } = await this.savedAdvice(spaceId, goal, suggestions);
    return { goal, facts, advice, canWrite: isDue && this.client !== null && suggestions.length > 0 };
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
   * Asks Claude for "Naš savjet", at most once a week for a space, however many members open the page. Everything is
   * counted here from the database, and nothing comes from the browser, so nobody can have other numbers explained.
   */
  async write(spaceId: string, userId: string): Promise<Advice | null> {
    const { savingsGoal: goal } = await requireMember(this.prisma, spaceId, userId);
    const facts = await this.facts(spaceId);
    const suggestions = facts.status === 'ready' ? firstSuggestions(facts.cuts, goal) : [];
    const { advice, isDue } = await this.savedAdvice(spaceId, goal, suggestions);
    if (!isDue || !this.client || suggestions.length === 0) return advice;
    const claimedAt = await this.claim(spaceId, userId);
    if (!claimedAt) return null; // someone else opened the page at the same moment

    const model = env.AI_ADVICE_MODEL;
    let written: Advice;
    try {
      const words = await writeAdvice({ client: this.client, model, suggestions, goal, startCall: (maxCost) => this.calls.start(userId, 'advice', model, maxCost) });
      written = { ...words, writtenOn: todayInSarajevo(claimedAt) };
    } catch (error) {
      if (!(error instanceof ExtractionFailed)) throw error;
      if (error.cause) {
        // The number and the request id help to find the reason. The message could quote a name.
        const { status, requestID } = error.cause instanceof APIError ? error.cause : {};
        this.logger.error(`status ${status}, request ${requestID}\n${describeSafely(error.cause)}`);
      }
      throw new ApiError('ai_failed');
    }

    return this.prisma.$transaction(async (tx) => {
      await lockAsMember(tx, spaceId, userId); // they could have left the group while Claude was writing
      // Only over our own claim. It is gone when someone deleted their expenses in the meantime, and then these words
      // could speak about them.
      const { count } = await tx.advice.updateMany({
        where: { spaceId, factsHash: UNWRITTEN, createdAt: claimedAt },
        data: { factsHash: adviceHash(goal, suggestions, [written.noticed.id, written.start.id]), tips: { ...written, from: writtenFrom(suggestions, [written.noticed.id, written.start.id]) } },
      });
      return count === 1 ? written : null;
    });
  }

  /** Writes down that the advice of this week is being written. Null when it already is, or when it isn't time yet. */
  private claim(spaceId: string, userId: string): Promise<Date | null> {
    const data = { factsHash: UNWRITTEN, tips: {}, createdAt: new Date() };
    return this.prisma.$transaction(async (tx) => {
      await lockAsMember(tx, spaceId, userId);
      const last = await tx.advice.findUnique({ where: { spaceId } });
      if (last && !isDueAfter(last)) return null;
      // Of two requests at the same moment only one changes a row: the other finds it already there, or already changed.
      const { count } = last ? await tx.advice.updateMany({ where: { spaceId, createdAt: last.createdAt }, data }) : await tx.advice.createMany({ data: { spaceId, ...data }, skipDuplicates: true });
      return count === 1 ? data.createdAt : null;
    });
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

  /** The last advice, if it doesn't contradict what the page shows now, and if it is time for a new one. */
  private async savedAdvice(spaceId: string, goal: number | null, suggestions: readonly PlannedCut[]): Promise<{ advice: Advice | null; isDue: boolean }> {
    const saved = await this.prisma.advice.findUnique({ where: { spaceId } });
    if (!saved || isDueAfter(saved)) return { advice: null, isDue: true };
    const { data: advice } = adviceSchema.safeParse(saved.tips);
    if (!advice) return { advice: null, isDue: false };
    const ids = [advice.noticed.id, advice.start.id];
    const { data: from } = writtenFromSchema.safeParse((saved.tips as { from?: unknown }).from);
    const fits = from !== undefined && saved.factsHash === adviceHash(goal, suggestions, ids) && hasSameAmounts(from, writtenFrom(suggestions, ids));
    return { advice: fits ? advice : null, isDue: false };
  }
}
