'use client';

import type { Expense, Suggestions } from '@money-tracker/shared';
import { TriangleAlert } from 'lucide-react';
import { ErrorMessage } from '@/components/message';
import { bs } from '@/text/bs';
import { ResultCard } from './result-card';
import { SpaceField, type SpaceChoice } from './space-choice';
import { usePreview } from './use-preview';

/** Every suggested expense, which the user can correct. Nothing is saved before the user confirms. */
export function Preview({
  suggestions,
  spaceChoice,
  onSaved,
  onCancel,
}: {
  suggestions: Suggestions;
  spaceChoice: SpaceChoice;
  onSaved: (expenses: Expense[]) => void;
  onCancel: () => void;
}) {
  const { rows, busy, error, save } = usePreview(suggestions.expenses, spaceChoice.space);
  return (
    <ResultCard
      rows={rows}
      busy={busy}
      scroll
      notice={
        suggestions.unusedNumbers.length > 0 && (
          <p className="mb-2 flex gap-2.5 rounded-[1.25rem] bg-note p-3.5 text-[0.9375rem] leading-6 text-note-text ring-1 ring-note-line/60 wrap-anywhere">
            <TriangleAlert className="mt-0.5 size-[18px] shrink-0" aria-hidden />
            {bs.add.unusedNumbers([...new Set(suggestions.unusedNumbers)].join('; '))}
          </p>
        )
      }
      onCancel={onCancel}
      onSave={async () => {
        const saved = await save();
        if (saved) onSaved(saved);
        return saved !== null;
      }}
    >
      <SpaceField choice={spaceChoice} />
      <ErrorMessage error={error} />
    </ResultCard>
  );
}
