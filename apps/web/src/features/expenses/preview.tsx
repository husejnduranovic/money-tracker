'use client';

import type { Expense, Suggestions } from '@money-tracker/shared';
import { useEffect, useRef } from 'react';
import { ErrorMessage } from '@/components/message';
import { Button } from '@/components/ui/button';
import { bs } from '@/text/bs';
import { writtenNumbers } from './expense-draft';
import { ExpenseFields } from './expense-fields';
import { SpaceField, type SpaceChoice } from './space-choice';
import { usePreview } from './use-preview';

/** Every suggested expense as an editable row. Nothing is saved before the user confirms. */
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
  const preview = usePreview(suggestions.expenses, spaceChoice.space);
  const formRef = useRef<HTMLFormElement>(null);
  const titleRef = useRef<HTMLHeadingElement>(null);

  useEffect(() => {
    titleRef.current?.focus(); // keyboards and screen readers continue here, not at the old button
  }, []);

  async function submit() {
    if (preview.busy) return;
    const saved = await preview.save();
    if (saved) onSaved(saved);
    else formRef.current?.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus();
  }

  return (
    <form
      ref={formRef}
      noValidate
      className="flex flex-col gap-5"
      onSubmit={(event) => {
        event.preventDefault();
        void submit();
      }}
    >
      <div className="flex flex-col gap-1">
        <h2 ref={titleRef} tabIndex={-1} className="text-lg font-medium outline-none">
          {bs.add.preview}
        </h2>
        <p className="text-sm text-muted-foreground">{bs.add.previewText}</p>
      </div>
      {suggestions.unusedNumbers.length > 0 && (
        <p className="rounded-lg border p-3 text-sm wrap-anywhere">
          {bs.add.unusedNumbers(writtenNumbers(suggestions.unusedNumbers))}
        </p>
      )}
      <SpaceField choice={spaceChoice} />
      <ul className="flex flex-col gap-4">
        {preview.rows.map(({ id, draft, problems, amountNote }, index) => (
          <li
            key={id}
            role="group"
            aria-label={bs.add.row(index + 1)}
            className="flex flex-col gap-4 rounded-lg border p-4"
          >
            <div className="flex items-center justify-between gap-2">
              <p className="font-medium">{bs.add.row(index + 1)}</p>
              <Button
                type="button"
                variant="outline"
                aria-label={bs.add.removeLabel(index + 1)}
                disabled={preview.busy}
                onClick={() => {
                  if (preview.rows.length === 1) onCancel();
                  else preview.remove(id);
                }}
              >
                {bs.add.remove}
              </Button>
            </div>
            <ExpenseFields
              draft={draft}
              problems={problems}
              amountNote={amountNote}
              onChange={(update) => preview.change(id, update)}
            />
          </li>
        ))}
      </ul>
      <div aria-live="polite">
        <p className="flex justify-between gap-4 font-medium">
          <span>{bs.add.total}</span>
          <span className="text-right wrap-anywhere">{preview.total}</span>
        </p>
        {!preview.complete && (
          <p className="text-sm text-muted-foreground">{bs.add.totalIncomplete}</p>
        )}
      </div>
      <ErrorMessage error={preview.error} />
      <div className="flex gap-2">
        <Button type="submit" className="flex-1" disabled={preview.busy}>
          {preview.busy ? bs.common.saving : bs.common.save}
        </Button>
        <Button
          type="button"
          variant="outline"
          className="flex-1"
          disabled={preview.busy}
          onClick={onCancel}
        >
          {bs.common.cancel}
        </Button>
      </div>
    </form>
  );
}
