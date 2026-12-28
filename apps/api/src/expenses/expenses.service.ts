import { Injectable } from '@nestjs/common';
import {
  categoryFigures,
  dailyRanges,
  detailsOf,
  eurCentsToFeninga,
  monthOf,
  monthRange,
  summarize,
  summaryRanges,
  todayInSarajevo,
  usualRange,
  type Category,
  type CategoryMonth,
  type DayTotal,
  type Details,
  type DetailsFilters,
  type Expense,
  type ExpenseFilters,
  type ExpenseInput,
  type ExpensePage,
  type SaveExpenses,
  type Summary,
} from '@money-tracker/shared';
import { fromDbDate, toDbDate } from '../database/dates.js';
import { PrismaService } from '../database/prisma.service.js';
import type { Expense as ExpenseRow, Prisma, Space } from '../generated/prisma/client.js';
import { ApiError } from '../http/api-error.js';
import { lockAsMember, requireMember, type Db } from '../spaces/space-access.js';

/** Loads the author's name, and whether they are still in this space. */
export function withAuthor(spaceId: string) {
  return {
    createdBy: {
      select: { name: true, memberships: { where: { spaceId }, select: { userId: true } } },
    },
  } satisfies Prisma.ExpenseInclude;
}

export type ExpenseWithAuthor = Prisma.ExpenseGetPayload<{ include: ReturnType<typeof withAuthor> }>;

/** Members change their own expenses. The owner also changes those of people who are no longer members. */
function canEdit(expense: ExpenseWithAuthor, space: Space, userId: string): boolean {
  if (expense.createdById === userId) return true;
  const authorIsMember = (expense.createdBy?.memberships.length ?? 0) > 0;
  return space.ownerId === userId && !authorIsMember;
}

export function toExpense(expense: ExpenseWithAuthor, space: Space, userId: string): Expense {
  const { id, spaceId, item, category, amount, originalAmount, originalCurrency } = expense;
  return {
    id,
    spaceId,
    item,
    category,
    date: fromDbDate(expense.date),
    amount,
    originalAmount,
    originalCurrency,
    createdBy: expense.createdBy && {
      name: expense.createdBy.name,
      isMe: expense.createdById === userId,
    },
    canEdit: canEdit(expense, space, userId),
  };
}

function inMonth(month: string) {
  const { from, before } = monthRange(month);
  return { gte: toDbDate(from), lt: toDbDate(before) };
}

/** What we store for one entered row. EUR is converted here, never in the browser or by a model. */
function toColumns({ item, category, date, amount, currency }: ExpenseInput) {
  return {
    item,
    category,
    date: toDbDate(date),
    amount: currency === 'EUR' ? eurCentsToFeninga(amount) : amount,
    originalAmount: amount,
    originalCurrency: currency,
  };
}

function isSameExpense(saved: ExpenseRow, spaceId: string, input: ExpenseInput): boolean {
  return (
    saved.spaceId === spaceId &&
    saved.item === input.item &&
    saved.category === input.category &&
    fromDbDate(saved.date) === input.date &&
    saved.originalAmount === input.amount &&
    saved.originalCurrency === input.currency
  );
}

@Injectable()
export class ExpensesService {
  constructor(private readonly prisma: PrismaService) {}

  /** Newest first, one page at a time. */
  async list(spaceId: string, userId: string, filters: ExpenseFilters): Promise<ExpensePage> {
    const space = await requireMember(this.prisma, spaceId, userId);
    const where: Prisma.ExpenseWhereInput = { spaceId, category: filters.category };
    if (filters.month) where.date = inMonth(filters.month);
    if (filters.after) {
      const [date = '', id = ''] = filters.after.split('_');
      where.OR = [{ date: { lt: toDbDate(date) } }, { date: toDbDate(date), id: { lt: id } }];
    }
    const rows = await this.prisma.expense.findMany({
      where,
      include: withAuthor(spaceId),
      orderBy: [{ date: 'desc' }, { id: 'desc' }],
      take: filters.limit + 1, // one extra row shows whether there is a next page
    });
    const page = rows.slice(0, filters.limit);
    const last = page.at(-1);
    return {
      expenses: page.map((row) => toExpense(row, space, userId)),
      next: last && rows.length > page.length ? `${fromDbDate(last.date)}_${last.id}` : null,
    };
  }

  /**
   * Saves one or more rows and makes this the user's current space.
   * Sending the same save again returns what is already there. The database refuses duplicates,
   * so this also holds for two requests at the same moment.
   */
  async save(spaceId: string, userId: string, { saveKey, openedBy, source, rows }: SaveExpenses): Promise<Expense[]> {
    // A preview that one person opened must never be saved under the name of another.
    if (openedBy !== userId) throw new ApiError('other_person');
    return this.prisma.$transaction(async (tx) => {
      const space = await lockAsMember(tx, spaceId, userId);
      const { count } = await tx.expense.createMany({
        data: rows.map((row, rowNo) => ({
          ...toColumns(row),
          spaceId,
          createdById: userId,
          source,
          saveKey,
          rowNo,
        })),
        skipDuplicates: true,
      });
      const saved = await tx.expense.findMany({
        where: { createdById: userId, saveKey },
        include: withAuthor(spaceId),
        orderBy: { rowNo: 'asc' },
      });
      // Either everything is new, or exactly this was saved before. Anything else means the key was
      // used for something different: undo, and let the user check the list.
      const matches =
        (count === rows.length || count === 0) &&
        saved.length === rows.length &&
        rows.every((row, index) => {
          const other = saved[index];
          return other !== undefined && isSameExpense(other, spaceId, row);
        });
      if (!matches) throw new ApiError('already_saved');
      await tx.user.update({ where: { id: userId }, data: { currentSpaceId: spaceId } });
      return saved.map((row) => toExpense(row, space, userId));
    });
  }

  async update(expenseId: string, userId: string, input: ExpenseInput): Promise<Expense> {
    return this.prisma.$transaction(async (tx) => {
      const space = await this.lockEditable(tx, expenseId, userId);
      const row = await tx.expense.update({
        where: { id: expenseId },
        data: toColumns(input),
        include: withAuthor(space.id),
      });
      return toExpense(row, space, userId);
    });
  }

  async delete(expenseId: string, userId: string): Promise<void> {
    await this.prisma.$transaction(async (tx) => {
      await this.lockEditable(tx, expenseId, userId);
      await tx.expense.delete({ where: { id: expenseId } });
    });
  }

  /** The numbers of Početna and Troškovi. The calculation itself is in packages/shared, the same as for the demo. */
  async summary(spaceId: string, userId: string, requestedMonth?: string): Promise<Summary> {
    const space = await requireMember(this.prisma, spaceId, userId);
    const today = todayInSarajevo();
    const month = requestedMonth ?? monthOf(today);
    const [figures, daily, largest, largestOf] = await Promise.all([
      this.figures(spaceId, month, today),
      this.prisma.expense.findMany({
        where: { spaceId, OR: dailyRanges(month, today).map(({ from, until }) => ({ date: { gte: toDbDate(from), lte: toDbDate(until) } })) },
        select: { date: true, category: true, item: true, amount: true },
      }),
      this.prisma.expense.findMany({
        where: { spaceId, date: inMonth(month) },
        orderBy: [{ amount: 'desc' }, { date: 'desc' }, { id: 'asc' }],
        take: 5,
        include: withAuthor(spaceId),
      }),
      this.prisma.expense.findMany({
        where: { spaceId, date: inMonth(month) },
        orderBy: [{ amount: 'desc' }, { date: 'desc' }, { id: 'asc' }],
        distinct: ['category'],
        select: { category: true, item: true, amount: true },
      }),
    ]);
    return summarize({ ...figures, daily: daily.map((one) => ({ ...one, date: fromDbDate(one.date) })), largestOf, today, month, budget: space.monthlyBudget, goal: space.savingsGoal ?? 0, largest: largest.map((row) => toExpense(row, space, userId)) });
  }

  /** The page of one category: its numbers and every expense in it this month. */
  async category(spaceId: string, userId: string, category: Category, requestedMonth?: string): Promise<CategoryMonth> {
    const space = await requireMember(this.prisma, spaceId, userId);
    const today = todayInSarajevo();
    const month = requestedMonth ?? monthOf(today);
    const [figures, expenses] = await Promise.all([
      this.figures(spaceId, month, today),
      this.prisma.expense.findMany({
        where: { spaceId, category, date: inMonth(month) },
        include: withAuthor(spaceId),
        orderBy: [{ date: 'desc' }, { id: 'desc' }],
      }),
    ]);
    return {
      ...categoryFigures({ ...figures, today, month, category }),
      expenses: expenses.map((row) => toExpense(row, space, userId)),
    };
  }

  /** Every expense from one day to another, both included, and for a single day also what a usual day costs. */
  async details(spaceId: string, userId: string, { from, until, category }: DetailsFilters): Promise<Details> {
    const space = await requireMember(this.prisma, spaceId, userId);
    const between = (range: { from: string; until: string }) => ({ spaceId, category, date: { gte: toDbDate(range.from), lte: toDbDate(range.until) } });
    const [rows, earlier] = await Promise.all([
      this.prisma.expense.findMany({ where: between({ from, until }), include: withAuthor(spaceId) }),
      from === until ? this.prisma.expense.findMany({ where: between(usualRange(from)), select: { date: true, category: true, item: true, amount: true } }) : null,
    ]);
    return detailsOf(
      rows.map((row) => toExpense(row, space, userId)),
      earlier && earlier.map((one) => ({ ...one, date: fromDbDate(one.date) })),
    );
  }

  /** One row per day and category, added up by the database. Call it only after the membership check. */
  private async figures(spaceId: string, month: string, today: string): Promise<{ rows: DayTotal[]; first: string | null }> {
    const [groups, { _min }] = await Promise.all([
      this.prisma.expense.groupBy({
        by: ['date', 'category'],
        where: { spaceId, OR: summaryRanges(month, today).map(({ from, before }) => ({ date: { gte: toDbDate(from), lt: toDbDate(before) } })) },
        _sum: { amount: true },
        _count: true,
      }),
      this.prisma.expense.aggregate({ where: { spaceId }, _min: { date: true } }),
    ]);
    return {
      rows: groups.map(({ date, category, _sum, _count }) => ({ date: fromDbDate(date), category, amount: _sum.amount ?? 0, count: _count })),
      first: _min.date && fromDbDate(_min.date),
    };
  }

  /** Checks that the user is in the expense's space and may change this expense. */
  private async lockEditable(tx: Db, expenseId: string, userId: string): Promise<Space> {
    const found = await tx.expense.findUnique({
      where: { id: expenseId },
      select: { spaceId: true },
    });
    if (!found) throw new ApiError('not_found');
    const space = await lockAsMember(tx, found.spaceId, userId);
    const expense = await tx.expense.findUnique({
      where: { id: expenseId },
      include: withAuthor(space.id),
    });
    if (!expense) throw new ApiError('not_found'); // deleted while we waited
    if (!canEdit(expense, space, userId)) throw new ApiError('not_allowed');
    return space;
  }
}
