/**
 * Prices in US cents per million tokens, from https://platform.claude.com/docs/en/about-claude/pricing
 * (checked on 27 December 2026). A model without a price here can't be used, because then the monthly
 * limit wouldn't work. Haiku costs more for prompts over 100,000 tokens; ours never come close.
 */
const prices = {
  'claude-haiku-5-5': { input: 10, output: 50 },
  'claude-sonnet-5-6': { input: 200, output: 1000 },
} as const;

export type Model = keyof typeof prices;
export const models = Object.keys(prices) as [Model, ...Model[]];

/** What a call costs, in millionths of a dollar. Whole numbers only, rounded up. */
export function costInMicroUsd(model: Model, inputTokens: number, outputTokens: number): number {
  const { input, output } = prices[model];
  return Math.ceil((inputTokens * input + outputTokens * output) / 100);
}
