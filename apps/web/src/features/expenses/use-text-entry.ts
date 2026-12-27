'use client';

import { suggestionsSchema, type Suggestions } from '@money-tracker/shared';
import { useEffect, useRef, useState } from 'react';
import { failureCode, request, type FailureCode } from '@/lib/api';
import { useAction } from '@/lib/use-action';
import { useEntryText } from './entry-text';
import { readingOf, type Reading } from './wrong-readings';

/** The API answers within 25 seconds, also when it has to ask the AI twice. */
const TIMEOUT_MS = 30_000;

/** Trying again won't help now, so the manual form opens. */
const OPENS_MANUAL_FORM: FailureCode[] = ['ai_failed', 'ai_daily_limit', 'ai_unavailable'];

export type Step =
  /** "nothingFound" is the answer without expenses. It can still say that money was received. */
  | { name: 'text'; nothingFound?: Suggestions }
  | { name: 'preview'; suggestions: Suggestions }
  | { name: 'manual'; reason?: unknown };

/** From the text to the preview, or to the manual form. The text stays until its expenses are saved. */
export function useTextEntry() {
  const { text, setText, takeRequest } = useEntryText();
  const [step, setStep] = useState<Step>({ name: 'text' });
  /** The last sentence and its answer, until the text changes. The owner can mark it as wrongly read. */
  const [reading, setReading] = useState<Reading | null>(null);
  const { busy, error, run, clearError } = useAction();

  function changeText(value: string) {
    setText(value);
    setReading(null);
    clearError();
    setStep({ name: 'text' });
  }

  function open(next: Step) {
    clearError();
    setStep(next);
  }

  /** After saving. A slow save can finish when a new sentence is already in the field, and that one stays. */
  function finish(savedText: string) {
    setText((now) => (now === savedText ? '' : now));
    setReading(null);
    open({ name: 'text' });
  }

  async function read() {
    if (text.trim() === '') return;
    setStep({ name: 'text' });
    setReading(null);
    await run(async () => {
      try {
        const suggestions = await request(suggestionsSchema, '/extract/text', 'POST', { text }, TIMEOUT_MS);
        setReading(readingOf(text, suggestions));
        setStep(
          suggestions.expenses.length > 0
            ? { name: 'preview', suggestions }
            : { name: 'text', nothingFound: suggestions },
        );
      } catch (failure) {
        if (!OPENS_MANUAL_FORM.includes(failureCode(failure))) throw failure;
        setStep({ name: 'manual', reason: failure });
      }
    });
  }

  // Sent from the field on Početna. The newest "read" is needed, but only when the page opens.
  const readRef = useRef(read);
  useEffect(() => {
    if (takeRequest()) void readRef.current();
  }, [takeRequest]);

  return { text, changeText, step, reading, open, finish, read, busy, error };
}
