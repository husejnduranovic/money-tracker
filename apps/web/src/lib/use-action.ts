'use client';

import { useCallback, useRef, useState } from 'react';
import { failureCode } from './api';
import { startOver } from './start-over';

/** Runs one save or delete at a time and remembers its error. A second click while it runs does nothing. */
export function useAction() {
  const running = useRef(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<unknown>(null);

  const run = useCallback(async (action: () => Promise<void>): Promise<boolean> => {
    if (running.current) return false;
    running.current = true;
    setBusy(true);
    setError(null);
    try {
      await action();
      return true;
    } catch (failure) {
      setError(failure);
      // The page belongs to the person who was here before, so nothing of theirs may stay on it.
      if (failureCode(failure) === 'other_person') startOver();
      return false;
    } finally {
      running.current = false;
      setBusy(false);
    }
  }, []);

  const clearError = useCallback(() => setError(null), []);
  return { busy, error, run, clearError };
}
