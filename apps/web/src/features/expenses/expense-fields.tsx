import { currencySchema, MAX_ITEM_LENGTH, type Currency } from '@money-tracker/shared';
import type { Ref } from 'react';
import { categoryOptions } from '@/components/app/category-options';
import { DateField } from '@/components/date-field';
import { Field } from '@/components/field';
import { Picker, type PickerOption } from '@/components/picker';
import { Input } from '@/components/ui/input';
import { bs } from '@/text/bs';
import { understoodAmount, type DraftProblems, type ExpenseDraft } from './expense-draft';

const text = bs.expenses;
const CURRENCIES: PickerOption<Currency>[] = currencySchema.options.map((currency) => ({ value: currency, label: text.currencies[currency] }));

/** The fields of one expense, used for adding and for editing. */
export function ExpenseFields({
  draft,
  problems,
  onChange,
  itemRef,
  amountNote,
}: {
  draft: ExpenseDraft;
  problems: DraftProblems;
  onChange: (change: Partial<ExpenseDraft>) => void;
  itemRef?: Ref<HTMLInputElement>;
  /** Shown before the understood amount, for example how it was calculated. */
  amountNote?: string;
}) {
  const understood = understoodAmount(draft);
  return (
    <>
      <Field label={text.item} problem={problems.item}>
        {(field) => (
          <Input
            {...field}
            ref={itemRef}
            value={draft.item}
            maxLength={MAX_ITEM_LENGTH}
            placeholder={text.itemPlaceholder}
            autoComplete="off"
            onChange={(event) => onChange({ item: event.target.value })}
          />
        )}
      </Field>
      <div className="grid grid-cols-[1fr_7rem] gap-3">
        <Field
          label={text.amount}
          problem={problems.amount}
          hint={
            understood
              ? [amountNote, text.equals(understood)].filter(Boolean).join(' ')
              : text.otherCurrencies
          }
        >
          {(field) => (
            <Input
              {...field}
              value={draft.amount}
              inputMode="decimal"
              placeholder={text.amountPlaceholder}
              autoComplete="off"
              onChange={(event) => onChange({ amount: event.target.value })}
            />
          )}
        </Field>
        <Field label={text.currency}>
          {(field) => (
            <Picker {...field} title={text.currency} value={draft.currency} options={CURRENCIES} onChange={(currency) => onChange({ currency })} />
          )}
        </Field>
      </div>
      <Field label={text.category} problem={problems.category}>
        {(field) => (
          <Picker {...field} title={text.category} value={draft.category} options={categoryOptions} onChange={(category) => onChange({ category })} />
        )}
      </Field>
      <Field label={text.date} problem={problems.date}>
        {(field) => <DateField {...field} value={draft.date} onChange={(date) => onChange({ date })} />}
      </Field>
    </>
  );
}
