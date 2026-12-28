// Shows three real "Naš savjet" texts for invented people, with what they cost. It calls the real API.
//   npm run advice:cost   shows what a run can cost at most, without calling anything
//   npm run advice        writes the three texts
// One run stops at 5.7 cents, whatever happens.
import { addDays, firstSuggestions, formatKm, savingsFacts, type Category, type SavingsExpense } from '@money-tracker/shared';
import { writeAdvice } from '../src/ai/advice.js';
import { createAnthropic } from '../src/ai/anthropic.js';
import { costInMicroUsd } from '../src/ai/models.js';
import { env } from '../src/env.js';

const MAX_COST_MICRO_USD = 57_000;
const TODAY = '2026-12-27';
const every = (days: number, count: number, item: string, amount: number, category: Category): SavingsExpense[] =>
  Array.from({ length: count }, (_, index) => ({ date: addDays(TODAY, -days * index), item, amount, category }));
/** The same every month, so that it is nothing unusual. */
const food = every(3, 58, 'namirnice', 4200, 'food');

const people: { who: string; goal: number | null; expenses: SavingsExpense[] }[] = [
  { who: 'Kafa i burek, cilj 100 KM', goal: 10_000, expenses: [...food, ...every(1, 30, 'kafa', 250, 'drinks'), ...every(3, 10, 'kafa', 250, 'drinks'), ...every(2, 15, 'burek', 450, 'food'), ...every(30, 5, 'Netflix', 1954, 'entertainment')] },
  { who: 'Kupovina veća nego obično, bez cilja', goal: null, expenses: [...food, ...every(30, 5, 'majica', 6000, 'shopping'), { date: addDays(TODAY, -9), item: 'jakna', amount: 18_900, category: 'shopping' }, ...every(4, 8, 'cigarete', 600, 'tobacco')] },
  { who: 'Pretplate, cilj 50 KM', goal: 5000, expenses: [...food, ...every(30, 5, 'Netflix', 2400, 'entertainment'), ...every(30, 5, 'Spotify', 1200, 'entertainment'), ...every(30, 5, 'teretana', 5000, 'entertainment')] },
];

const model = env.AI_ADVICE_MODEL;
// A call has about 2,600 tokens in. At most 3,000 can come out, and there are at most two calls for each text.
const most = costInMicroUsd(model, 4000, 3000);
const usd = (micro: number) => `$${(micro / 1_000_000).toFixed(4)}`;
if (process.argv.includes('--cost')) {
  console.log(`${model}: usually about ${usd(costInMicroUsd(model, 2600, 700) * people.length)}, at most ${usd(Math.min(MAX_COST_MICRO_USD, most * 2 * people.length))}.`);
  process.exit(0);
}

const client = createAnthropic();
if (!client) throw new Error('ANTHROPIC_API_KEY is missing in .env.');
let spent = 0;
for (const { who, goal, expenses } of people) {
  const facts = savingsFacts({ expenses, first: expenses.map(({ date }) => date).toSorted()[0]!, today: TODAY });
  if (facts.status !== 'ready') throw new Error('Not enough expenses');
  const suggestions = firstSuggestions(facts.cuts, goal);
  console.log(`\n== ${who}`);
  for (const { cut, less, saving } of suggestions) console.log(`   (${cut.name ?? cut.category}: ${formatKm(cut.amount)}${cut.times ? `, ${cut.times} → ${cut.times - less}` : ''}, štedi ${formatKm(saving)})`);
  const calls: string[] = [];
  try {
    const advice = await writeAdvice({
      client,
      model,
      suggestions,
      goal,
      startCall: async () => {
        if (spent + most > MAX_COST_MICRO_USD) throw new Error('This run has reached its limit.');
        spent += most;
        return async (call) => {
          const cost = call.costMicroUsd ?? most;
          spent += cost - most;
          calls.push(`${call.result}, ${call.inputTokens} + ${call.outputTokens} tokens, ${usd(cost)}, ${(call.durationMs / 1000).toFixed(1)} s`);
        };
      },
    });
    console.log(`${advice.noticed.text}\n${advice.start.text}\n${advice.why}`);
  } catch (error) {
    console.log(`No text: ${error instanceof Error ? error.message : 'unknown error'}`);
  }
  console.log(`   [${calls.join('; ')}]`);
}
console.log(`\nSpent: ${usd(spent)}`);
