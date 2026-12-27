import type { Expense, Me, Suggestions } from '@money-tracker/shared';
import { vi } from 'vitest';

const id = (last: string) => `00000000-0000-7000-8000-${last.padStart(12, '0')}`;
const privateSpace = (last: string) => ({ id: id(last), type: 'private' as const, name: null, isOwner: true });

export const HOUSE = { id: id('c1'), type: 'group' as const, name: 'Kuća', isOwner: false };
export const TRIP = { id: id('c2'), type: 'group' as const, name: 'Put', isOwner: false };
export const ANA: Me = { id: id('a1'), name: 'Ana', email: 'ana@example.com', canMarkWrong: false, currentSpaceId: id('b1'), spaces: [privateSpace('b1'), HOUSE, TRIP] };
export const EMIR: Me = { id: id('a2'), name: 'Emir', email: 'emir@example.com', canMarkWrong: false, currentSpaceId: id('b2'), spaces: [privateSpace('b2')] };

export const COFFEE: Suggestions = {
  expenses: [{ item: 'Kafa', category: 'drinks', date: '2026-12-01', amount: 200, currency: 'BAM', otherCurrency: false, unconfirmed: false, maybeNotSpent: false, calculation: null }],
  received: [],
  unusedNumbers: [],
};

export function expense(spaceId: string): Expense {
  return { id: id('e1'), spaceId, item: 'Kafa', category: 'drinks', date: '2026-12-01', amount: 200, originalAmount: 200, originalCurrency: 'BAM', createdBy: { name: 'Ana', isMe: true }, canEdit: true };
}

/** An answer, an error code, or a function that decides when to answer. */
type Answer = object | string | ((body: unknown) => object | string | Promise<object | string>);

/** Stands in for our API. Keys look like "GET /me"; everything else answers "not found". */
export function fakeApi(answers: Record<string, Answer>) {
  const calls: string[] = [];
  const fetch = vi.fn(async (url: string, { method = 'GET', body }: RequestInit = {}) => {
    const key = `${method} ${url.replace('/api', '')}`;
    calls.push(key);
    const found = answers[key] ?? 'not_found';
    const answer = typeof found === 'function' ? await found(typeof body === 'string' ? JSON.parse(body) : undefined) : found;
    return typeof answer === 'string' ? Response.json({ error: answer }, { status: answer === 'not_logged_in' ? 401 : 404 }) : Response.json(answer);
  });
  vi.stubGlobal('fetch', fetch);
  return { answers, calls };
}

/** A promise that the test finishes when it wants. */
export function later<Value>() {
  let finish!: (value: Value) => void;
  const promise = new Promise<Value>((resolve) => (finish = resolve));
  return { promise, finish };
}
