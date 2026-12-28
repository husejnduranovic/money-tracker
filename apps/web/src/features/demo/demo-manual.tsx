'use client';

import type { ExpenseInput } from '@money-tracker/shared';
import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { emptyDraft, readDraft, type DraftProblems } from '@/features/expenses/expense-draft';
import { ExpenseFields } from '@/features/expenses/expense-fields';
import { bs, site } from '@/text/bs';

/** The form of the real app with a day filled in. The expense goes only into the memory of this page. */
export function DemoManual({ date, onSave }: { date: string; onSave: (input: ExpenseInput) => void }) {
  const [draft, setDraft] = useState(() => emptyDraft(date));
  const [problems, setProblems] = useState<DraftProblems>({});
  return (
    <form
      noValidate
      aria-label={bs.add.manualTitle}
      className="layer flex min-w-0 flex-col gap-5 rounded-[1.75rem] p-5"
      onSubmit={(event) => {
        event.preventDefault();
        const { input, problems: found } = readDraft(draft);
        setProblems(found ?? {});
        if (input) onSave(input);
      }}
    >
      <ExpenseFields draft={draft} problems={problems} onChange={(change) => setDraft((old) => ({ ...old, ...change }))} />
      <p className="text-[0.9375rem] leading-6 text-muted-foreground">{site.demo.previewText}</p>
      <Button type="submit" className="h-14! rounded-full text-[1.0625rem]">
        {bs.common.save}
      </Button>
    </form>
  );
}
