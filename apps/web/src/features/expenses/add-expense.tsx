'use client';

import { formatKm, type Expense } from '@money-tracker/shared';
import { useRef, useState } from 'react';
import { Field } from '@/components/field';
import { ErrorMessage } from '@/components/message';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { spaceName } from '@/features/session/session';
import { bs } from '@/text/bs';
import { ManualExpense } from './manual-expense';
import { Preview } from './preview';
import { useSpaceChoice } from './space-choice';
import { useManualExpense } from './use-manual-expense';
import { useTextEntry } from './use-text-entry';

/** Text -> preview -> save, with the manual form next to it. What was typed survives every switch. */
export function AddExpense() {
  const spaceChoice = useSpaceChoice();
  const entry = useTextEntry();
  const manual = useManualExpense(spaceChoice.space);
  const [savedText, setSavedText] = useState('');
  const titleRef = useRef<HTMLHeadingElement>(null);
  const { step, text } = entry;

  function finish(expenses: Expense[]) {
    const space = spaceChoice.spaces.find(({ id }) => id === expenses[0]?.spaceId);
    const items = expenses.map(({ item }) => item).join(', ');
    const total = formatKm(expenses.reduce((sum, { amount }) => sum + amount, 0));
    setSavedText(bs.add.saved(items, total, space ? spaceName(space) : ''));
    entry.changeText('');
    titleRef.current?.focus(); // the preview with the pressed button is gone
  }

  return (
    <div className="flex max-w-md flex-col gap-5">
      <h1 ref={titleRef} tabIndex={-1} className="text-2xl font-semibold outline-none">
        {bs.expenses.addTitle}
      </h1>

      {step.name === 'text' && (
        <>
          <p role="status" className="empty:hidden rounded-lg border p-3 text-sm wrap-anywhere">
            {savedText}
          </p>
          <form
            noValidate
            className="flex flex-col gap-5"
            onSubmit={(event) => {
              event.preventDefault();
              setSavedText('');
              void entry.read();
            }}
          >
            <Field label={bs.add.text} hint={bs.add.textHint}>
              {(field) => (
                <Textarea
                  {...field}
                  value={text}
                  placeholder={bs.add.textPlaceholder}
                  readOnly={entry.busy} // the preview must match what is written here
                  onChange={(event) => entry.changeText(event.target.value)}
                  onKeyDown={(event) => {
                    if (event.key === 'Enter' && (event.ctrlKey || event.metaKey)) {
                      event.preventDefault();
                      event.currentTarget.form?.requestSubmit();
                    }
                  }}
                />
              )}
            </Field>
            <p role="status" className="empty:hidden text-sm">
              {entry.busy && bs.add.readingLong}
              {step.nothingFound && bs.add.nothingFound}
            </p>
            <ErrorMessage error={entry.error} />
            <Button type="submit" disabled={entry.busy || text.trim() === ''}>
              {entry.busy ? bs.add.reading : bs.add.read}
            </Button>
          </form>
          <Button variant="outline" disabled={entry.busy} onClick={() => entry.open({ name: 'manual' })}>
            {bs.add.manual}
          </Button>
        </>
      )}

      {step.name === 'preview' && (
        <Preview
          suggestions={step.suggestions}
          spaceChoice={spaceChoice}
          onSaved={finish}
          onCancel={() => entry.open({ name: 'text' })}
        />
      )}

      {step.name === 'manual' && (
        <>
          <ErrorMessage error={step.reason} />
          {text.trim() !== '' && (
            <section aria-label={bs.add.yourText} className="rounded-lg border p-3 text-sm">
              <h2 className="text-muted-foreground">{bs.add.yourText}</h2>
              <p className="whitespace-pre-wrap wrap-anywhere">{text}</p>
            </section>
          )}
          <Button variant="outline" onClick={() => entry.open({ name: 'text' })}>
            {bs.add.back}
          </Button>
          <ManualExpense form={manual} spaceChoice={spaceChoice} />
        </>
      )}
    </div>
  );
}
