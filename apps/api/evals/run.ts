// Tests the AI on sentences with known correct answers. It calls the real API and costs money.
//   npm run eval:cost   shows what a run costs, without calling anything
//   npm run eval        runs it, and compares the result with the run before
// Your own sentences go in evals/private/real.json, in the same format as sentences.json. That
// folder is ignored by git. The results are saved there too, because they contain the sentences.
import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import type { SuggestedExpense } from '@money-tracker/shared';
import { createAnthropic } from '../src/ai/anthropic.js';
import { extractText, ExtractionFailed, type CallReport } from '../src/ai/extract-text.js';
import { costInMicroUsd } from '../src/ai/models.js';
import { TEXT_PROMPT } from '../src/ai/text-prompt.js';
import { env } from '../src/env.js';
import { EVAL_TODAY, FIELDS, score, sentencesSchema, type Field, type Sentence } from './score.js';

const MAX_COST_USD = 0.5; // one run stops here, whatever happens
const AT_ONCE = 5;

// Guesses for the cost shown before a run. Corrected after the first real run.
const TOKENS_PER_CALL = { input: 2500, output: 500 };

const folder = (path: string) => fileURLToPath(new URL(path, import.meta.url));
const resultsFolder = folder('./private/results/');
const usd = (microUsd: number) => `$${(microUsd / 1_000_000).toFixed(4)}`;

/** "brief 8, rule 7" */
function countEach(names: string[]): string {
  const counts = new Map<string, number>();
  for (const name of names) counts.set(name, (counts.get(name) ?? 0) + 1);
  return [...counts].map(([name, count]) => `${name} ${count}`).join(', ');
}

function load(path: string): Sentence[] {
  const file = folder(path);
  return existsSync(file) ? sentencesSchema.parse(JSON.parse(readFileSync(file, 'utf8'))) : [];
}

interface Outcome {
  sentence: Sentence;
  got: SuggestedExpense[] | null; // null: no usable answer
  rows: Record<Field, boolean>[];
  extra: number;
  correct: boolean;
}

interface Summary {
  model: string;
  effort: string;
  /** Changes when the prompt changes. */
  prompt: string;
  sentences: number;
  percent: Record<string, number>;
  costMicroUsd: number;
}

const sentences = [...load('./sentences.json'), ...load('./private/real.json')];
const model = env.AI_TEXT_MODEL;
const effort = env.AI_TEXT_EFFORT;

console.log(`${sentences.length} sentences (${countEach(sentences.map(({ origin }) => origin))})`);
console.log(`Model ${model}, effort ${effort}`);
const estimate = costInMicroUsd(model, TOKENS_PER_CALL.input, TOKENS_PER_CALL.output) * sentences.length;
console.log(`Expected cost about ${usd(estimate)}. The run stops before it passes $${MAX_COST_USD}.`);

if (!process.argv.includes('--cost')) await run();

async function run(): Promise<void> {
  const client = createAnthropic();
  if (!client) throw new Error('ANTHROPIC_API_KEY is missing in .env');

  const reports: CallReport[] = [];
  let spent = 0;
  /** Like the limits in the app: the highest possible cost counts until the real one is known. */
  const startCall = (maxCost: number) => {
    if (spent + maxCost > MAX_COST_USD * 1_000_000) throw new Error(`The run reached $${MAX_COST_USD}`);
    spent += maxCost;
    return Promise.resolve((report: CallReport) => {
      spent += (report.costMicroUsd ?? maxCost) - maxCost;
      reports.push(report);
      return Promise.resolve();
    });
  };

  const outcomes: Outcome[] = [];
  const waiting = [...sentences.entries()];
  async function work(): Promise<void> {
    for (let next = waiting.shift(); next; next = waiting.shift()) {
      const [index, sentence] = next;
      let got: SuggestedExpense[] | null = null;
      try {
        got = await extractText({ client: client!, model, effort, text: sentence.text, today: EVAL_TODAY, startCall });
      } catch (error) {
        if (!(error instanceof ExtractionFailed)) throw error;
        if (error.cause) console.error(`"${sentence.text}": ${String(error.cause)}`);
      }
      const result = score(sentence, got ?? []);
      outcomes[index] = { sentence, got, ...result, correct: got !== null && result.correct };
    }
  }
  await Promise.all(Array.from({ length: AT_ONCE }, work));

  showMistakes(outcomes);
  const summary = summarize(outcomes, spent);
  showSummary(summary, previous());
  showCalls(reports);
  mkdirSync(resultsFolder, { recursive: true });
  const file = `${resultsFolder}${new Date().toISOString().replaceAll(':', '-')}.json`;
  writeFileSync(file, JSON.stringify({ summary, outcomes }, null, 2));
  console.log(`Saved in ${file}`);
}

function summarize(outcomes: Outcome[], costMicroUsd: number): Summary {
  const share = (list: boolean[]) => Math.round((1000 * list.filter(Boolean).length) / list.length) / 10;
  const rows = outcomes.flatMap((outcome) => outcome.rows);
  const percent: Record<string, number> = { 'whole sentence': share(outcomes.map(({ correct }) => correct)) };
  for (const field of FIELDS) percent[field] = share(rows.map((row) => row[field]));
  const prompt = createHash('sha256').update(TEXT_PROMPT).digest('hex').slice(0, 8);
  return { model, effort, prompt, sentences: outcomes.length, percent, costMicroUsd };
}

function previous(): Summary | null {
  const last = existsSync(resultsFolder) ? readdirSync(resultsFolder).sort().at(-1) : undefined;
  return last ? (JSON.parse(readFileSync(resultsFolder + last, 'utf8')) as { summary: Summary }).summary : null;
}

function showMistakes(outcomes: Outcome[]): void {
  const wrong = outcomes.filter(({ correct }) => !correct);
  console.log(`\n${wrong.length} sentences with a mistake`);
  for (const { sentence, got, rows, extra } of wrong) {
    console.log(`\n  "${sentence.text}" (${sentence.origin})`);
    if (!got) {
      console.log('    no usable answer');
      continue;
    }
    const fields = FIELDS.filter((field) => rows.some((row) => !row[field]));
    console.log(`    wrong: ${[...fields, ...(extra ? [`${extra} extra`] : [])].join(', ')}`);
    console.log(`    expected ${JSON.stringify(sentence.expect)}`);
    console.log(`    got      ${JSON.stringify(got)}`);
  }
}

function showSummary(now: Summary, before: Summary | null): void {
  const name = ({ model, effort, prompt, sentences }: Summary) =>
    `${model}, effort ${effort}, prompt ${prompt}, ${sentences} sentences`;
  console.log(`\nNow:    ${name(now)}`);
  if (before) console.log(`Before: ${name(before)}`);
  for (const [field, value] of Object.entries(now.percent)) {
    const old = before?.percent[field];
    console.log(`  ${field.padEnd(15)} ${old === undefined ? '' : `${old}% -> `}${value}%`);
  }
  console.log(`  ${'cost'.padEnd(15)} ${before ? `${usd(before.costMicroUsd)} -> ` : ''}${usd(now.costMicroUsd)}`);
}

function showCalls(reports: CallReport[]): void {
  const average = (list: number[]) => Math.round(list.reduce((sum, value) => sum + value, 0) / list.length);
  const times = reports.map(({ durationMs }) => durationMs).sort((a, b) => a - b);
  console.log(`\n${reports.length} calls: ${countEach(reports.map(({ result }) => result))}`);
  console.log(`  tokens per call: ${average(reports.map((r) => r.inputTokens))} in, ${average(reports.map((r) => r.outputTokens))} out`);
  console.log(`  time: usually ${times[Math.floor(times.length / 2)]} ms, slowest ${times.at(-1)} ms`);
}
