'use client';

import { suggestionsSchema, type SuggestedExpense } from '@money-tracker/shared';
import { useState } from 'react';
import { failureCode, request, type FailureCode } from '@/lib/api';
import { useAction } from '@/lib/use-action';

/** The API answers within 25 seconds, also when it has to ask the AI twice. */
const TIMEOUT_MS = 30_000;

/** Trying again won't help now, so the manual form opens. */
const OPENS_MANUAL_FORM: FailureCode[] = ['ai_failed', 'ai_daily_limit', 'ai_unavailable'];

export type Step =
  | { name: 'text'; nothingFound?: boolean }
  | { name: 'preview'; suggestions: SuggestedExpense[] }
  | { name: 'manual'; reason?: unknown };

/** From the text to the preview, or to the manual form. The text stays until its expenses are saved. */
export function useTextEntry() {
  const [text, setText] = useState('');
  const [step, setStep] = useState<Step>({ name: 'text' });
  const { busy, error, run, clearError } = useAction();

  function changeText(value: string) {
    setText(value);
    clearError();
    setStep({ name: 'text' });
  }

  function open(next: Step) {
    clearError();
    setStep(next);
  }

  async function read() {
    if (text.trim() === '') return;
    setStep({ name: 'text' });
    await run(async () => {
      try {
        const { expenses } = await request(suggestionsSchema, '/extract/text', 'POST', { text }, TIMEOUT_MS);
        setStep(
          expenses.length > 0
            ? { name: 'preview', suggestions: expenses }
            : { name: 'text', nothingFound: true },
        );
      } catch (failure) {
        if (!OPENS_MANUAL_FORM.includes(failureCode(failure))) throw failure;
        setStep({ name: 'manual', reason: failure });
      }
    });
  }

  return { text, changeText, step, open, read, busy, error };
}
