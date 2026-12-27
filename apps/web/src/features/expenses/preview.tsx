'use client';

import type { Expense, Suggestions } from '@money-tracker/shared';
import { Info, TriangleAlert } from 'lucide-react';
import type { ReactNode } from 'react';
import { ErrorMessage } from '@/components/message';
import { bs } from '@/text/bs';
import { ResultCard } from './result-card';
import { SpaceField, type SpaceChoice } from './space-choice';
import { usePreview } from './use-preview';
import { amountIn } from './use-rows';

/** Says calmly that received money isn't an expense, with the amounts if there are any. */
export const receivedText = ({ received }: Suggestions) =>
  bs.add.received(received.flatMap(({ amount, currency }) => (amount === null ? [] : [amountIn(amount, currency)])).join(', '));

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
        <>
          {suggestions.received.length > 0 && <Notice icon={<Info aria-hidden />}>{receivedText(suggestions)}</Notice>}
          {suggestions.unusedNumbers.length > 0 && (
            <Notice icon={<TriangleAlert aria-hidden />}>{bs.add.unusedNumbers([...new Set(suggestions.unusedNumbers)].join('; '))}</Notice>
          )}
        </>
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

function Notice({ icon, children }: { icon: ReactNode; children: ReactNode }) {
  return (
    <p className="mb-2 flex gap-2.5 rounded-[1.25rem] bg-note p-3.5 text-[0.9375rem] leading-6 text-note-text ring-1 ring-note-line/60 wrap-anywhere [&>svg]:mt-0.5 [&>svg]:size-[18px] [&>svg]:shrink-0">
      {icon}
      <span className="min-w-0">{children}</span>
    </p>
  );
}
