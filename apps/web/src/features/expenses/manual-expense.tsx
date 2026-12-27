'use client';

import { formatKm } from '@money-tracker/shared';
import { useRef } from 'react';
import { ErrorMessage } from '@/components/message';
import { Button } from '@/components/ui/button';
import { spaceName } from '@/features/session/session';
import { bs } from '@/text/bs';
import { ExpenseFields } from './expense-fields';
import { SpaceField, type SpaceChoice } from './space-choice';
import type { useManualExpense } from './use-manual-expense';

/** One expense, entered by hand. Works without AI. */
export function ManualExpense({
  form,
  spaceChoice,
}: {
  form: ReturnType<typeof useManualExpense>;
  spaceChoice: SpaceChoice;
}) {
  const { saved } = form;
  const itemRef = useRef<HTMLInputElement>(null);
  const savedSpace = saved && spaceChoice.spaces.find(({ id }) => id === saved.spaceId);

  return (
    <form
      noValidate
      aria-label={bs.add.manualTitle}
      className="flex flex-col gap-5"
      onSubmit={(event) => {
        event.preventDefault();
        void form.submit().then((done) => {
          if (done) itemRef.current?.focus(); // ready for the next one
        });
      }}
    >
      <p role="status" className="empty:hidden rounded-lg border p-3 text-sm">
        {saved &&
          bs.expenses.saved(
            saved.item,
            formatKm(saved.amount),
            savedSpace ? spaceName(savedSpace) : '',
          )}
      </p>
      <SpaceField choice={spaceChoice} />
      <ExpenseFields
        draft={form.draft}
        problems={form.problems}
        onChange={form.change}
        itemRef={itemRef}
      />
      <ErrorMessage error={form.error} />
      <Button type="submit" disabled={form.busy}>
        {form.busy ? bs.common.saving : bs.common.save}
      </Button>
    </form>
  );
}
