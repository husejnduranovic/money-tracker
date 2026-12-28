import { randomUUID } from 'node:crypto';
import type { INestApplicationContext } from '@nestjs/common';
import { eurCentsToFeninga, todayInSarajevo } from '@money-tracker/shared';
import { MOCK_BUDGETS, MOCK_GOALS, MOCK_GROUP, mockExpenses } from '@money-tracker/shared/mock';
import { UsersService } from '../src/auth/users.service.js';
import { toDbDate } from '../src/database/dates.js';
import { PrismaService } from '../src/database/prisma.service.js';
import type { PrismaClient } from '../src/generated/prisma/client.js';
import { MOCK_DATABASE } from './guard.js';

/** Tests use the test database, which is made new for every run. */
const ALLOWED = [MOCK_DATABASE, 'money_tracker_test'];

/**
 * Gives a new user six months of invented expenses and a group with an invented partner. Someone who already has
 * expenses or a group keeps exactly what they have, so changes made while trying the app stay.
 */
export async function fillWithMockData(prisma: PrismaClient, userId: string, today = todayInSarajevo()): Promise<void> {
  const [found] = await prisma.$queryRaw<{ name: string }[]>`SELECT current_database()::text AS name`;
  if (!found || !ALLOWED.includes(found.name)) throw new Error('Refusing to write invented data into this database');

  await prisma.$transaction(async (tx) => {
    const own = await tx.space.findFirstOrThrow({ where: { ownerId: userId, type: 'private' } });
    await tx.$queryRaw`SELECT 1 FROM "Space" WHERE id = ${own.id}::uuid FOR UPDATE`; // two logins at once fill only once
    const has = (await tx.expense.count({ where: { spaceId: own.id } })) + (await tx.spaceMember.count({ where: { userId, spaceId: { not: own.id } } }));
    if (has > 0) return;

    // Nobody can log in as the partner: Google never gives this id to anyone.
    const partner = await tx.user.upsert({
      where: { googleSub: 'mock-partner' },
      update: {},
      create: { googleSub: 'mock-partner', email: 'partner@example.com', name: MOCK_GROUP.partner },
    });
    const group = await tx.space.create({
      data: {
        type: 'group',
        name: MOCK_GROUP.name,
        ownerId: userId,
        monthlyBudget: MOCK_BUDGETS.group,
        savingsGoal: MOCK_GOALS.group,
        members: { create: [{ userId }, { userId: partner.id }] },
      },
    });
    await tx.space.update({ where: { id: own.id }, data: { monthlyBudget: MOCK_BUDGETS.private, savingsGoal: MOCK_GOALS.private } });
    await tx.expense.createMany({
      data: mockExpenses
        .filter(({ date }) => date <= today) // the app never has expenses from the future
        .map(({ space, by, date, item, category, amount, currency }) => ({
          spaceId: space === 'private' ? own.id : group.id,
          createdById: by === 'me' ? userId : partner.id,
          item,
          category,
          date: toDbDate(date),
          amount: currency === 'EUR' ? eurCentsToFeninga(amount) : amount,
          originalAmount: amount,
          originalCurrency: currency,
          source: 'text',
          saveKey: randomUUID(),
          rowNo: 0,
        })),
    });
  });
}

/** After every login with Google, a new user gets the invented expenses before they see the first page. */
export function fillAtLogin(app: INestApplicationContext): void {
  const prisma = app.get(PrismaService);
  const users = app.get(UsersService);
  const findOrCreate = users.findOrCreate.bind(users);
  users.findOrCreate = async (profile) => {
    const id = await findOrCreate(profile);
    await fillWithMockData(prisma, id);
    return id;
  };
}
