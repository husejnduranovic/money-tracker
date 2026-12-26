'use client';

import { formatKm } from '@money-tracker/shared';
import { useRef } from 'react';
import { Field } from '@/components/field';
import { ErrorMessage } from '@/components/message';
import { Button } from '@/components/ui/button';
import { NativeSelect, NativeSelectOption } from '@/components/ui/native-select';
import { spaceName } from '@/features/session/session';
import { bs } from '@/text/bs';
import { ExpenseFields } from './expense-fields';
import { useAddExpense } from './use-add-expense';

export function AddExpense() {
  const form = useAddExpense();
  const { space, saved } = form;
  const itemRef = useRef<HTMLInputElement>(null);
  const savedSpace = saved && form.spaces.find(({ id }) => id === saved.spaceId);

  return (
    <form
      noValidate
      className="flex max-w-md flex-col gap-5"
      onSubmit={(event) => {
        event.preventDefault();
        void form.submit().then((done) => {
          if (done) itemRef.current?.focus(); // ready for the next one
        });
      }}
    >
      <h1 className="text-2xl font-semibold">{bs.expenses.addTitle}</h1>
      <p role="status" className="empty:hidden rounded-lg border p-3 text-sm">
        {saved &&
          bs.expenses.saved(
            saved.item,
            formatKm(saved.amount),
            savedSpace ? spaceName(savedSpace) : '',
          )}
      </p>
      <Field
        label={bs.spaces.label}
        problem={form.problems.space}
        hint={space && (space.type === 'private' ? bs.spaces.privateHint : bs.spaces.groupHint)}
      >
        {(field) => (
          <NativeSelect
            {...field}
            value={space?.id ?? ''}
            onChange={(event) => form.changeSpace(event.target.value)}
          >
            {!space && (
              <NativeSelectOption value="" disabled>
                {bs.common.choose}
              </NativeSelectOption>
            )}
            {form.spaces.map((option) => (
              <NativeSelectOption key={option.id} value={option.id}>
                {spaceName(option)}
              </NativeSelectOption>
            ))}
          </NativeSelect>
        )}
      </Field>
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
