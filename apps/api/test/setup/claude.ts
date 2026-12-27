import type Anthropic from '@anthropic-ai/sdk';
import { vi } from 'vitest';
import type { AnthropicClient } from '../../src/ai/anthropic.js';
import type { AnsweredExpense, SaidDay } from '../../src/ai/text-answer.js';

/** One expense as the model reports it. Without changes: "kafa 3 KM", with no day named. */
export function said(
  change: Partial<Omit<AnsweredExpense, 'day'>> & { day?: Partial<SaidDay> } = {},
): AnsweredExpense {
  return {
    item: 'kafa',
    money: 'spent',
    amountText: '3 KM',
    amount: '3',
    priceFor: 'total',
    quantity: '1',
    currency: 'km',
    category: 'drinks',
    ...change,
    day: { said: 'not_said', count: null, day: null, month: null, year: null, ...change.day },
  };
}

/** A whole answer, with a thinking block first, as the real API can send it. */
export function answer(
  content: unknown,
  { stopReason = 'end_turn' }: { stopReason?: Anthropic.StopReason } = {},
): Anthropic.Message {
  return {
    stop_reason: stopReason,
    content: [
      { type: 'thinking', thinking: '', signature: 'x' },
      { type: 'text', text: typeof content === 'string' ? content : JSON.stringify(content) },
    ],
    usage: { input_tokens: 2000, output_tokens: 100 },
  } as unknown as Anthropic.Message;
}

/** A stand-in for Claude. Give it the next answer with "create.mockResolvedValueOnce(...)". */
export function fakeClaude() {
  const create = vi.fn<(request: Anthropic.MessageCreateParamsNonStreaming) => Promise<Anthropic.Message>>();
  return { create, client: { messages: { create } } as unknown as AnthropicClient };
}
