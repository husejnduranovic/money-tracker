import { Body, Controller, Delete, Get, HttpCode, Param, Patch, Post, Query } from '@nestjs/common';
import {
  categorySchema,
  detailsFiltersSchema,
  expenseFiltersSchema,
  expenseInputSchema,
  idSchema,
  saveExpensesSchema,
  summaryFiltersSchema,
  type Category,
  type CategoryMonth,
  type Details,
  type DetailsFilters,
  type Expense,
  type ExpenseFilters,
  type ExpenseInput,
  type ExpensePage,
  type SaveExpenses,
  type Summary,
} from '@money-tracker/shared';
import type { z } from 'zod';
import { UserId } from '../auth/session.guard.js';
import { ExpensesService } from './expenses.service.js';

@Controller()
export class ExpensesController {
  constructor(private readonly expenses: ExpensesService) {}

  @Get('spaces/:id/expenses')
  list(
    @UserId() userId: string,
    @Param('id', { schema: idSchema }) spaceId: string,
    @Query({ schema: expenseFiltersSchema }) filters: ExpenseFilters,
  ): Promise<ExpensePage> {
    return this.expenses.list(spaceId, userId, filters);
  }

  @Post('spaces/:id/expenses')
  async save(
    @UserId() userId: string,
    @Param('id', { schema: idSchema }) spaceId: string,
    @Body({ schema: saveExpensesSchema }) body: SaveExpenses,
  ): Promise<{ expenses: Expense[] }> {
    return { expenses: await this.expenses.save(spaceId, userId, body) };
  }

  @Get('spaces/:id/summary')
  summary(
    @UserId() userId: string,
    @Param('id', { schema: idSchema }) spaceId: string,
    @Query({ schema: summaryFiltersSchema }) filters: z.infer<typeof summaryFiltersSchema>,
  ): Promise<Summary> {
    return this.expenses.summary(spaceId, userId, filters.month);
  }

  /** The expenses behind one number, such as a day, a week or a month. */
  @Get('spaces/:id/details')
  details(
    @UserId() userId: string,
    @Param('id', { schema: idSchema }) spaceId: string,
    @Query({ schema: detailsFiltersSchema }) filters: DetailsFilters,
  ): Promise<Details> {
    return this.expenses.details(spaceId, userId, filters);
  }

  @Get('spaces/:id/categories/:category')
  category(
    @UserId() userId: string,
    @Param('id', { schema: idSchema }) spaceId: string,
    @Param('category', { schema: categorySchema }) category: Category,
    @Query({ schema: summaryFiltersSchema }) filters: z.infer<typeof summaryFiltersSchema>,
  ): Promise<CategoryMonth> {
    return this.expenses.category(spaceId, userId, category, filters.month);
  }

  @Patch('expenses/:id')
  update(
    @UserId() userId: string,
    @Param('id', { schema: idSchema }) id: string,
    @Body({ schema: expenseInputSchema }) body: ExpenseInput,
  ): Promise<Expense> {
    return this.expenses.update(id, userId, body);
  }

  @Delete('expenses/:id')
  @HttpCode(204)
  delete(
    @UserId() userId: string,
    @Param('id', { schema: idSchema }) id: string,
  ): Promise<void> {
    return this.expenses.delete(id, userId);
  }
}
