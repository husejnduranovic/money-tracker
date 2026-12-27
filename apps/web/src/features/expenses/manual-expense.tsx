'use client';

import { useEffect, useRef } from 'react';
import { ErrorMessage } from '@/components/message';
import { Button } from '@/components/ui/button';
import { bs } from '@/text/bs';
import { ExpenseFields } from './expense-fields';
import { SpaceField, type SpaceChoice } from './space-choice';
import type { useManualExpense } from './use-manual-expense';

/** One expense, entered by hand. Works without AI. */
export function ManualExpense({ form, spaceChoice }: { form: ReturnType<typeof useManualExpense>; spaceChoice: SpaceChoice }) {
  const itemRef = useRef<HTMLInputElement>(null);
  const formRef = useRef<HTMLFormElement>(null);

  useEffect(() => itemRef.current?.focus(), []);

  return (
    <form
      ref={formRef}
      noValidate
      aria-label={bs.add.manualTitle}
      className="flex flex-col gap-5 layer rounded-[1.75rem] p-5"
      onSubmit={(event) => {
        event.preventDefault();
        void form.submit().then((done) => {
          if (!done) requestAnimationFrame(() => formRef.current?.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus());
        });
      }}
    >
      <ExpenseFields draft={form.draft} problems={form.problems} onChange={form.change} itemRef={itemRef} />
      <SpaceField choice={spaceChoice} />
      <ErrorMessage error={form.error} />
      <Button type="submit" className="h-14! rounded-full text-[1.0625rem]" disabled={form.busy}>
        {form.busy ? bs.common.saving : bs.common.save}
      </Button>
    </form>
  );
}
