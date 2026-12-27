'use client';

import { amountToInput, MAX_AMOUNT, parseAmount, spaceSummarySchema, type Budget, type SpaceSummary } from '@money-tracker/shared';
import { Target } from 'lucide-react';
import { useState } from 'react';
import { ConfirmDialog } from '@/components/confirm-dialog';
import { Field } from '@/components/field';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { spaceName } from '@/features/session/session';
import { request } from '@/lib/api';
import { refreshSpace } from '@/lib/use-api';
import { bs } from '@/text/bs';
import { BudgetPart } from './budget-part';

/** The budget of the open space. Its owner can also set, change and remove it. Without one, a member sees nothing. */
export function SpaceBudget({ space, budget, today }: { space: SpaceSummary; budget: Budget | null; today: string }) {
  const [typed, setTyped] = useState<string | null>(null); // null: the dialog is closed
  const open = () => setTyped(budget ? amountToInput(budget.amount) : '');
  const text = typed?.trim() ?? '';
  const amount = parseAmount(text);
  const isValid = text === '' || (amount !== null && amount > 0 && amount <= MAX_AMOUNT);

  return (
    <>
      {budget ? (
        <BudgetPart budget={budget} today={today} onEdit={space.isOwner ? open : undefined} />
      ) : (
        space.isOwner && (
          <Button variant="outline" className="mt-4 rounded-full" onClick={open}>
            <Target aria-hidden /> {bs.budget.set}
          </Button>
        )
      )}
      <ConfirmDialog
        open={typed !== null}
        onClose={() => setTyped(null)}
        title={bs.budget.title}
        text={bs.budget.dialogText(spaceName(space))}
        confirmLabel={bs.common.save}
        busyLabel={bs.common.saving}
        destructive={false}
        disabled={!isValid}
        onConfirm={async () => {
          await request(spaceSummarySchema, `/spaces/${space.id}`, 'PATCH', { monthlyBudget: text === '' ? null : amount });
          await refreshSpace(space.id);
        }}
      >
        <Field label={bs.budget.amount} problem={isValid ? undefined : bs.budget.problem}>
          {(field) => <Input {...field} value={typed ?? ''} inputMode="decimal" autoComplete="off" placeholder={bs.budget.placeholder} onChange={(event) => setTyped(event.target.value)} />}
        </Field>
      </ConfirmDialog>
    </>
  );
}
