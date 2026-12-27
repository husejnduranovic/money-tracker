import { randomUUID } from 'node:crypto';
import { addDays, todayInSarajevo, type Category } from '@money-tracker/shared';
import { toDbDate } from '../../src/database/dates.js';
import type { PrismaClient } from '../../src/generated/prisma/client.js';

/** For the savings plan: 40 coffees of 2 KM in the last 30 days, a subscription, medicine, and enough older days. */
export async function addCoffees(prisma: PrismaClient, spaceId: string, createdById: string): Promise<void> {
  const today = todayInSarajevo();
  const rows: [number, string, Category, number][] = [
    ...Array.from({ length: 40 }, (_, index): [number, string, Category, number] => [index % 30, 'kafa sa Emirom', 'drinks', 200]),
    ...[2, 32, 62].map((days): [number, string, Category, number] => [days, 'Netflix', 'entertainment', 1954]),
    [40, 'lijekovi', 'health', 9000],
    [3, 'lijekovi', 'health', 12_000],
  ];
  await prisma.expense.createMany({
    data: rows.map(([days, item, category, amount]) => ({ spaceId, createdById, item, category, date: toDbDate(addDays(today, -days)), amount, originalAmount: amount, originalCurrency: 'BAM', source: 'manual', saveKey: randomUUID(), rowNo: 0 })),
  });
}
