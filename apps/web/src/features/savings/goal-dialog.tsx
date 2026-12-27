'use client';

import { amountToInput, MAX_AMOUNT, parseAmount } from '@money-tracker/shared';
import { useState } from 'react';
import { ConfirmDialog } from '@/components/confirm-dialog';
import { Field } from '@/components/field';
import { Input } from '@/components/ui/input';
import { bs } from '@/text/bs';

const text = bs.savings;

/** Asks for the savings goal. An empty field removes it. Mounted only while it is open. */
export function GoalDialog({ goal, spaceName, onClose, onSave }: { goal: number | null; spaceName: string; onClose: () => void; onSave: (goal: number | null) => Promise<void> }) {
  const [typed, setTyped] = useState(goal === null ? '' : amountToInput(goal));
  const amount = parseAmount(typed.trim());
  const isEmpty = typed.trim() === '';
  const isValid = isEmpty || (amount !== null && amount > 0 && amount <= MAX_AMOUNT);
  return (
    <ConfirmDialog open onClose={onClose} title={text.goalTitle} text={text.goalDialog(spaceName)} confirmLabel={bs.common.save} busyLabel={bs.common.saving} destructive={false} disabled={!isValid} onConfirm={() => onSave(isEmpty ? null : amount)}>
      <Field label={text.goalAmount} problem={isValid ? undefined : text.goalProblem}>
        {(field) => <Input {...field} value={typed} inputMode="decimal" autoComplete="off" placeholder={text.goalPlaceholder} onChange={(event) => setTyped(event.target.value)} />}
      </Field>
    </ConfirmDialog>
  );
}
