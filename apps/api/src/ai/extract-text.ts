import type Anthropic from '@anthropic-ai/sdk';
import { setTimeout as sleep } from 'node:timers/promises';
import { APIConnectionError, APIConnectionTimeoutError, APIError } from '@anthropic-ai/sdk';
import { zodOutputFormat } from '@anthropic-ai/sdk/helpers/zod';
import type { SuggestedExpense } from '@money-tracker/shared';
import { costInMicroUsd, type Model } from './models.js';
import { toSuggestion } from './suggest.js';
import { joinAnswers, readTextAnswer, textAnswerSchema, type CheckedExpense } from './text-answer.js';
import { TEXT_PROMPT, wrapMessage } from './text-prompt.js';

// The one place that asks the model to read a message. The API and the evals use the same code,
// so the evals test what users really get.

export type Effort = 'low' | 'medium' | 'high';
export type CallResult = 'ok' | 'invalid' | 'refusal' | 'max_tokens' | 'error';

/** About one finished call, for the log. Never contains what was written. */
export interface CallReport {
  result: CallResult;
  inputTokens: number;
  outputTokens: number;
  /** Null when we can't know, for example after a timeout. */
  costMicroUsd: number | null;
  durationMs: number;
}

/** Called before every call to the model, with the most it can cost. Throws when a limit is reached. */
export type StartCall = (maxCostMicroUsd: number) => Promise<(report: CallReport) => Promise<void>>;

/** No usable answer. The user continues with the manual form. "cause" is the technical reason, if any. */
export class ExtractionFailed extends Error {}

// Thinking counts as output too, so this leaves room for it next to a long list of expenses.
const MAX_TOKENS = 8000;
const TOTAL_TIMEOUT_MS = 25_000; // for all tries together; the web server gives up after 30 seconds
const format = zodOutputFormat(textAnswerSchema);

type Outcome =
  | { result: 'ok'; expenses: CheckedExpense[] }
  | { result: 'invalid'; expenses: CheckedExpense[] | null; problems: string[] }
  | { result: 'refusal' | 'max_tokens' | 'error' };

/** Decides whether an answer can be used. "stop_reason" comes first: a cut-off answer is not an answer. */
function judge(answer: Anthropic.Message, text: string): Outcome {
  if (answer.stop_reason === 'refusal' || answer.stop_reason === 'max_tokens') {
    return { result: answer.stop_reason };
  }
  // The answer can start with "thinking" blocks, so the text is found by its type, not its position.
  const written = answer.content.flatMap((block) => (block.type === 'text' ? [block.text] : [])).join('');
  if (answer.stop_reason !== 'end_turn' || written === '') return { result: 'error' };
  const { expenses, problems } = readTextAnswer(written, text);
  return expenses && problems.length === 0 ? { result: 'ok', expenses } : { result: 'invalid', expenses, problems };
}

/** Claude is busy or the connection broke, so the same call may work a moment later. */
function isPassing(cause: unknown): boolean {
  if (cause instanceof APIConnectionError) return !(cause instanceof APIConnectionTimeoutError);
  return cause instanceof APIError && (cause.status === 429 || (cause.status ?? 0) >= 500);
}

export async function extractText(options: {
  client: Pick<Anthropic, 'messages'>;
  model: Model;
  effort: Effort;
  text: string;
  /** Today in Sarajevo. Only our code uses it; the model isn't told the date. */
  today: string;
  startCall: StartCall;
}): Promise<SuggestedExpense[]> {
  const { client, model, effort, text, today, startCall } = options;
  const messages: Anthropic.MessageParam[] = [{ role: 'user', content: wrapMessage(text) }];
  const signal = AbortSignal.timeout(TOTAL_TIMEOUT_MS);

  let repeated = false; // the same call again, after a passing error
  let corrected = false; // asked to correct an answer
  /** The last answer with the right shape. Amounts we couldn't confirm are already empty in it. */
  let usable: { expenses: CheckedExpense[]; problems: string[] } | null = null;
  const suggestions = ({ expenses }: { expenses: CheckedExpense[] }) =>
    expenses.map((said) => toSuggestion(said, today));

  for (;;) {
    // No tools and nothing about the user: the model sees only our instructions and this message.
    const request: Anthropic.MessageCreateParamsNonStreaming = {
      model,
      max_tokens: MAX_TOKENS,
      system: TEXT_PROMPT,
      messages,
      output_config: { effort, format },
    };
    // A token is at least one byte, so the size of the request is more than its tokens can be.
    const maxInputTokens = Buffer.byteLength(JSON.stringify(request));
    let finish: Awaited<ReturnType<StartCall>>;
    try {
      finish = await startCall(costInMicroUsd(model, maxInputTokens, MAX_TOKENS));
    } catch (error) {
      if (usable) return suggestions(usable); // no budget left for the correction
      throw error;
    }
    const startedAt = performance.now();
    const durationMs = () => Math.round(performance.now() - startedAt);

    let answer: Anthropic.Message;
    try {
      answer = await client.messages.create(request, { signal });
    } catch (cause) {
      // An answer with an error status isn't billed. After a timeout we can't know.
      const refused = cause instanceof APIError && cause.status !== undefined;
      await finish({
        result: 'error',
        inputTokens: 0,
        outputTokens: 0,
        costMicroUsd: refused ? 0 : null,
        durationMs: durationMs(),
      });
      if (repeated || !isPassing(cause)) {
        if (usable) return suggestions(usable);
        throw new ExtractionFailed('The call failed', { cause });
      }
      repeated = true;
      await sleep(500);
      continue;
    }

    const outcome = judge(answer, text);
    const { input_tokens: inputTokens, output_tokens: outputTokens } = answer.usage;
    await finish({
      result: outcome.result,
      inputTokens,
      outputTokens,
      costMicroUsd: costInMicroUsd(model, inputTokens, outputTokens),
      durationMs: durationMs(),
    });

    if ((outcome.result === 'ok' || outcome.result === 'invalid') && outcome.expenses) {
      const latest = { expenses: outcome.expenses, problems: outcome.result === 'invalid' ? outcome.problems : [] };
      usable = usable ? { ...latest, expenses: joinAnswers(usable, latest, text) } : latest;
      if (outcome.result === 'ok') return suggestions(usable);
    }
    // After a refusal or a cut-off answer, asking again would give the same.
    if (outcome.result !== 'invalid' || corrected) {
      // One amount we can't confirm must not cost the user the other expenses.
      if (usable) return suggestions(usable);
      throw new ExtractionFailed('No usable answer');
    }

    // One more try: the model gets its own answer back, unchanged, with what was wrong with it.
    corrected = true;
    messages.push(
      { role: 'assistant', content: answer.content },
      {
        role: 'user',
        content: `Your answer has these problems:\n${outcome.problems.join('\n')}\nReturn the whole corrected list.`,
      },
    );
  }
}
