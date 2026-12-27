// Tests the AI on sentences with known correct answers. It calls the real API and costs money.
//   npm run eval:cost   shows what a run costs, without calling anything
//   npm run eval        runs it, and compares the result with the run before
// Your own sentences go in evals/private, as real.json or as the file downloaded from Profil, in the same format as sentences.json. That
// folder is ignored by git. The results are saved there too, because they contain the sentences.
// Real sentences are counted apart and only check the result. Never change the prompt because of them:
// then they would no longer show how the AI does on sentences it wasn't prepared for.
import { createHash } from 'node:crypto';
import { appendFileSync, existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import Anthropic, { APIError } from '@anthropic-ai/sdk';
import type { SuggestedExpense, Suggestions } from '@money-tracker/shared';
import { createAnthropic } from '../src/ai/anthropic.js';
import { autoSaveBlockers, BLOCKERS, type Blocker } from '../src/ai/auto-save.js';
import { extractText, ExtractionFailed, type CallReport } from '../src/ai/extract-text.js';
import { costInMicroUsd } from '../src/ai/models.js';
import { TEXT_PROMPT } from '../src/ai/text-prompt.js';
import { env } from '../src/env.js';
import { readTextAnswer } from '../src/ai/text-answer.js';
import { accuracy, FIELDS, score, sentencesSchema, todayOf, type Accuracy, type Field, type Mistake, type Sentence } from './score.js';

/** One run stops here, whatever happens. Change it for one run with $env:EVAL_MAX_USD. */
const MAX_COST_USD = Number(process.env.EVAL_MAX_USD ?? 0.1);
if (!(MAX_COST_USD > 0)) throw new Error('EVAL_MAX_USD must be a number with a dot, such as 0.05');
const AT_ONCE = 2;
/** Every call in progress reserves its highest possible cost: 8,000 tokens out, and a long way in. */
const RESERVED_TOKENS = { input: 12_000, output: 8000 };

// For the cost shown before a run. Measured in the first real run, rounded up.
const TOKENS_PER_CALL = { input: 3100, output: 150 };

const folder = (path: string) => fileURLToPath(new URL(path, import.meta.url));
const resultsFolder = folder('./private/results/');
const spentFile = folder('./private/spent.txt'); // one line per run: when, model, millionths of a dollar
const usd = (microUsd: number) => `$${(microUsd / 1_000_000).toFixed(4)}`;

function spentBefore(): number {
  const lines = existsSync(spentFile) ? readFileSync(spentFile, 'utf8').trim().split('\n') : [];
  return lines.reduce((sum, line) => sum + Number(line.split(' ')[2] ?? 0), 0);
}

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
  missing: number;
  correct: boolean;
  mistake: Mistake | null;
  /** Money that Claude said was received. The app names it and never saves it. */
  received: Suggestions['received'];
  /** Why the preview would open if auto-save were on. Null when there is nothing to save. */
  blockers: Blocker[] | null;
  /** What Claude wrote, so that a rule can be tried again on it without paying. */
  answers: string[];
}

interface Summary {
  model: string;
  effort: string;
  /** Changes when the prompt changes. */
  prompt: string;
  sentences: number;
  /** The first set of sentences that aren't real. */
  main: Accuracy;
  /** The sets that were added later. */
  second?: Accuracy;
  third?: Accuracy;
  real?: Accuracy;
  costMicroUsd: number;
}

// Whatever the file says, private sentences count as real, so they never mix with the others.
// A file downloaded from Profil can simply be put there next to real.json.
const privateFiles = existsSync(folder('./private/')) ? readdirSync(folder('./private/')).filter((name) => name.endsWith('.json')) : [];
const everyReal = new Map(privateFiles.flatMap((name) => load(`./private/${name}`)).map((sentence) => [`${sentence.today} ${sentence.text}`, sentence]));
const real = [...everyReal.values()].map((sentence): Sentence => ({ ...sentence, origin: 'real' }));
const sentences = [...load('./sentences.json'), ...real];
/** Every group is counted apart: they were made at different times and for different reasons. */
const GROUPS = { first: 'First set', second: 'Second set, invented later', third: 'Third set, about money that was not spent, and shops', real: 'Real sentences, only to check' };
type Group = keyof typeof GROUPS;
const groupOf = ({ origin, set }: Sentence): Group => (origin === 'real' ? 'real' : set);

for (const { text, check } of real) {
  if (check?.length) console.log(`Look at this one first, then delete "check": "${text}"\n  ${check.join('\n  ')}`);
}

const model = env.AI_TEXT_MODEL;
const effort = env.AI_TEXT_EFFORT;

console.log(`${sentences.length} sentences (${countEach(sentences.map(({ origin }) => origin))})`);
console.log(`Model ${model}, effort ${effort}`);
const estimate = costInMicroUsd(model, TOKENS_PER_CALL.input, TOKENS_PER_CALL.output) * sentences.length;
console.log(`Expected cost about ${usd(estimate)}. The run stops before it passes $${MAX_COST_USD}.`);
console.log(`Spent in all runs until now: ${usd(spentBefore())}`);

if (!process.argv.includes('--cost')) {
  const reserved = AT_ONCE * costInMicroUsd(model, RESERVED_TOKENS.input, RESERVED_TOKENS.output);
  if (estimate + reserved > MAX_COST_USD * 1_000_000) {
    throw new Error(`The run would stop halfway. It needs EVAL_MAX_USD of at least ${usd(estimate + reserved)}`);
  }
  mkdirSync(resultsFolder, { recursive: true }); // before the first call, so that the cost is always written down
  let spent = 0;
  try {
    await run((microUsd) => (spent += microUsd));
  } catch (error) {
    console.error(`\nThe run stopped and no result was saved. ${String(error)}`);
    process.exitCode = 1;
  } finally {
    // Also after a run that stopped: those calls were paid for too.
    appendFileSync(spentFile, `${new Date().toISOString()} ${model} ${spent}\n`);
    console.log(`Spent in this run: at most ${usd(spent)}. In all runs: ${usd(spentBefore())}`);
  }
  process.exit();
}

async function run(addCost: (microUsd: number) => number): Promise<void> {
  const client = createAnthropic();
  if (!client) throw new Error('ANTHROPIC_API_KEY is missing in .env');

  const reports: CallReport[] = [];
  /** Like the limits in the app: the highest possible cost counts until the real one is known. */
  const startCall = (maxCost: number) => {
    if (addCost(0) + maxCost > MAX_COST_USD * 1_000_000) throw new Error(`The run reached $${MAX_COST_USD}`);
    addCost(maxCost);
    return Promise.resolve((report: CallReport) => {
      addCost((report.costMicroUsd ?? maxCost) - maxCost);
      reports.push(report);
      return Promise.resolve();
    });
  };

  // Shows what our check refused, also when the second try repaired it. Otherwise we wouldn't see
  // whether the check is too strict.
  const refused: string[] = [];
  const watch = (text: string, answers: string[]): Pick<typeof client, 'messages'> => {
    const create = async (request: Anthropic.MessageCreateParamsNonStreaming, options?: Anthropic.RequestOptions) => {
      const answer = await client.messages.create(request, options);
      const written = answer.content.flatMap((block) => (block.type === 'text' ? [block.text] : [])).join('');
      answers.push(written);
      const { problems } = readTextAnswer(written, text);
      if (problems.length > 0) refused.push(`"${text}"\n    ${problems.join('\n    ')}\n    answer: ${written}`);
      return answer;
    };
    return { messages: { create } } as unknown as Pick<typeof client, 'messages'>;
  };

  const outcomes: Outcome[] = [];
  const waiting = [...sentences.entries()];
  async function work(): Promise<void> {
    for (let next = waiting.shift(); next; next = waiting.shift()) {
      const [index, sentence] = next;
      let got: SuggestedExpense[] | null = null;
      let received: Suggestions['received'] = [];
      const answers: string[] = [];
      try {
        ({ expenses: got, received } = await extractText({ client: watch(sentence.text, answers), model, effort, text: sentence.text, today: todayOf(sentence), startCall }));
      } catch (error) {
        if (!(error instanceof ExtractionFailed)) throw error;
        // A wrong key or an empty account fails for every sentence. Without this the result would be
        // 0%, which says nothing about the AI.
        const { cause } = error;
        if (cause instanceof APIError && cause.status && cause.status < 500 && cause.status !== 429) {
          throw new Error(`Claude refused the request, so nothing was measured: ${cause.message}`, { cause: error });
        }
        if (cause) console.error(`"${sentence.text}": ${String(cause)}`);
      }
      const result = score(sentence, got ?? []);
      const failed = got === null ? { correct: false, mistake: 'money' as const } : {};
      outcomes[index] = { sentence, got, received, ...result, ...failed, blockers: got && blockersFor(sentence, answers), answers };
    }
  }
  // When one stops, no new calls start, but the open ones finish, so that their real cost is known.
  const stopAll = (error: unknown) => {
    waiting.length = 0;
    throw error;
  };
  const results = await Promise.allSettled(Array.from({ length: AT_ONCE }, () => work().catch(stopAll)));
  for (const result of results) if (result.status === 'rejected') throw result.reason;

  showMistakes(outcomes);
  showAutoSave(outcomes);
  console.log(`\n${refused.length} answers our check refused${refused.map((one) => `\n  ${one}`).join('')}`);
  const prompt = createHash('sha256').update(TEXT_PROMPT).digest('hex').slice(0, 8);
  const summary = summarize(outcomes, { model, effort, prompt, costMicroUsd: addCost(0) });
  showSummary(summary, previous());
  showCalls(reports);
  const file = `${resultsFolder}${new Date().toISOString().replaceAll(':', '-')}.json`;
  writeFileSync(file, JSON.stringify({ summary, outcomes, refused }, null, 2));
  console.log(`Saved in ${file}`);
}

/** Auto-save is off in the app. This only shows what it would do. */
function blockersFor(sentence: Sentence, answers: string[]): Blocker[] | null {
  const { text } = sentence;
  // With more than one answer, the last one says enough: "corrected" stops it anyway.
  const answer = readTextAnswer(answers.at(-1) ?? '', text);
  if (!answer.expenses) return ['corrected'];
  if (answer.expenses.every(({ money }) => money === 'received')) return null; // nothing to save
  return autoSaveBlockers(text, answer, { corrected: answers.length > 1, today: todayOf(sentence) });
}

function showAutoSave(outcomes: Outcome[]): void {
  console.log('\nAuto-save (off in the app, this is what it would do)');
  for (const [key, name] of Object.entries(GROUPS)) {
    const group = outcomes.filter(({ sentence }) => groupOf(sentence) === key);
    if (group.length === 0) continue;
    const saved = group.filter(({ blockers }) => blockers?.length === 0);
    const wrong = saved.filter(({ mistake, sentence }) => mistake === 'money' || sentence.mustOpenPreview);
    const small = saved.filter((one) => !wrong.includes(one) && one.mistake === 'small');
    console.log(`  ${name}: ${saved.length} of ${group.length} sentences saved without a preview, ${wrong.length} of them with a money mistake (target 0), ${small.length} with a small one`);
    for (const { sentence } of wrong) console.log(`    WRONG: "${sentence.text}"${sentence.mustOpenPreview ? ` (must open the preview: ${sentence.mustOpenPreview})` : ''}`);
    for (const { sentence } of small) console.log(`    small: "${sentence.text}"`);
    for (const { sentence, blockers } of group) {
      if (!sentence.mustOpenPreview || blockers?.length === 0) continue;
      console.log(blockers ? `    opened the preview, as it must: "${sentence.text}" (${blockers.join(', ')})` : `    no expense found, so there was no preview: "${sentence.text}"`);
    }
    const blocked = group.flatMap(({ blockers }) => (blockers?.length ? [blockers] : []));
    const rows = Object.entries(BLOCKERS).map(([key, reason]) => {
      const having = blocked.filter((list) => list.includes(key as Blocker));
      return { reason, all: having.length, only: having.filter((list) => list.length === 1).length };
    });
    for (const { reason, all, only } of rows.filter(({ all }) => all > 0).sort((a, b) => b.all - a.all)) {
      console.log(`    ${String(all).padStart(3)} blocked, ${only} by this alone: ${reason}`);
    }
  }
  // The owner's rule: a corrected answer with fewer expenses never wins. How often does that matter?
  const count = (sentence: Sentence, answer: string) => readTextAnswer(answer, sentence.text).expenses?.length ?? 0;
  const shorter = outcomes.filter(({ sentence, answers }) => {
    const [first, second] = answers;
    return first !== undefined && second !== undefined && count(sentence, second) > 0 && count(sentence, second) < count(sentence, first);
  });
  console.log(`  A corrected answer lost only because it had fewer expenses: ${shorter.length}`);
  for (const { sentence } of shorter) console.log(`    "${sentence.text}"`);
}

type Answers = Pick<Outcome, 'sentence' | 'got'>[];

function summarize(answers: Answers, about: Pick<Summary, 'model' | 'effort' | 'prompt' | 'costMicroUsd'>): Summary {
  const { model, effort, prompt, costMicroUsd } = about;
  const count = (group: Group) => {
    const some = answers.filter(({ sentence }) => groupOf(sentence) === group);
    return some.length > 0 ? accuracy(some) : undefined;
  };
  return {
    model,
    effort,
    prompt,
    sentences: answers.length,
    main: count('first') ?? accuracy([]),
    second: count('second'),
    third: count('third'),
    real: count('real'),
    costMicroUsd,
  };
}

/** The last run, counted again with the expected answers of today, so that both runs are measured the same way. */
function previous(): Summary | null {
  const last = existsSync(resultsFolder) ? readdirSync(resultsFolder).sort().at(-1) : undefined;
  if (!last) return null;
  const saved = JSON.parse(readFileSync(resultsFolder + last, 'utf8')) as { summary: Summary; outcomes: Answers };
  const today = new Map(sentences.map((sentence) => [sentence.text, sentence]));
  const answers = saved.outcomes.flatMap(({ sentence, got }) => {
    const current = today.get(sentence.text);
    return current ? [{ sentence: current, got }] : [];
  });
  return summarize(answers, saved.summary);
}

function showMistakes(outcomes: Outcome[]): void {
  const wrong = outcomes.filter(({ correct }) => !correct);
  const perGroup = countEach(wrong.map(({ sentence }) => groupOf(sentence)));
  const kinds = countEach(wrong.flatMap(({ mistake }) => mistake ?? []));
  console.log(`\n${wrong.length} sentences with a mistake (${perGroup}; ${kinds})`);
  for (const { sentence, got, received, rows, extra, missing, mistake } of wrong) {
    console.log(`\n  ${mistake === 'money' ? 'MONEY' : 'small'}: "${sentence.text}" (${groupOf(sentence)}, ${sentence.origin})`);
    if (sentence.openProblem) console.log(`    known open problem: ${sentence.openProblem}`);
    if (!got) {
      console.log('    no usable answer');
      continue;
    }
    const fields = FIELDS.filter((field) => rows.some((row) => !row[field]));
    console.log(`    wrong: ${[...fields, ...(missing ? [`${missing} missing`] : []), ...(extra ? [`${extra} extra`] : [])].join(', ')}`);
    console.log(`    expected ${JSON.stringify(sentence.expect)}`);
    console.log(`    got      ${JSON.stringify(got)}`);
    if (received.length > 0) console.log(`    received ${JSON.stringify(received)}`);
  }
  const text = ({ sentence }: Outcome) => `\n    "${sentence.text}" (${groupOf(sentence)})`;
  const asked = outcomes.filter(({ got }) => got?.some(({ maybeNotSpent }) => maybeNotSpent));
  console.log(`\nAsked "is this an expense?" in ${asked.length} sentences${asked.map((one) => `${text(one)}${one.sentence.mayAsk ? '' : ', not needed'}`).join('')}`);
  const told = outcomes.filter(({ received }) => received.length > 0);
  console.log(`Said "received money isn't an expense" in ${told.length} sentences${told.map(text).join('')}`);
}

function showSummary(now: Summary, before: Summary | null): void {
  const name = ({ model, effort, prompt, sentences }: Summary) =>
    `${model}, effort ${effort}, prompt ${prompt}, ${sentences} sentences`;
  console.log(`\nNow:    ${name(now)}`);
  if (before) console.log(`Before: ${name(before)}`);
  console.log(`${GROUPS.first}:`);
  showAccuracy(now.main, before?.main);
  if (now.second) {
    console.log(`${GROUPS.second}:`);
    showAccuracy(now.second, before?.second);
  }
  if (now.third) {
    console.log(`${GROUPS.third}:`);
    showAccuracy(now.third, before?.third);
  }
  if (now.real) {
    console.log(`${GROUPS.real}:`);
    showAccuracy(now.real, before?.real);
  }
  console.log(`  ${'cost'.padEnd(17)} ${before ? `${usd(before.costMicroUsd)} -> ` : ''}${usd(now.costMicroUsd)}`);
}

function showAccuracy(now: Accuracy, before?: Accuracy): void {
  const line = (name: string, value: string, old?: string) =>
    console.log(`  ${name.padEnd(17)} ${old === undefined ? '' : `${old} -> `}${value}`);
  for (const [field, value] of Object.entries(now.percent)) {
    const old = before?.percent[field];
    line(field, `${value}%`, old === undefined ? undefined : `${old}%`);
  }
  line('money mistakes', `${now.money} of ${now.sentences} sentences`, before && `${before.money}`);
  line('only small ones', `${now.small} of ${now.sentences} sentences`, before && `${before.small}`);
  // The percentages are about the expected expenses only, so these two are shown apart.
  line('missing expenses', `${now.missing} of ${now.expected}`, before && `${before.missing} of ${before.expected}`);
  line('extra expenses', `${now.extra}`, before && `${before.extra}`);
}

function showCalls(reports: CallReport[]): void {
  const average = (list: number[]) => Math.round(list.reduce((sum, value) => sum + value, 0) / list.length);
  const times = reports.map(({ durationMs }) => durationMs).sort((a, b) => a - b);
  console.log(`\n${reports.length} calls: ${countEach(reports.map(({ result }) => result))}`);
  console.log(`  tokens per call: ${average(reports.map((r) => r.inputTokens))} in, ${average(reports.map((r) => r.outputTokens))} out`);
  console.log(`  time: usually ${times[Math.floor(times.length / 2)]} ms, slowest ${times.at(-1)} ms`);
}
