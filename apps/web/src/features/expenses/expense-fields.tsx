import {
  categorySchema,
  currencySchema,
  EARLIEST_DATE,
  MAX_ITEM_LENGTH,
  todayInSarajevo,
} from '@money-tracker/shared';
import type { Ref } from 'react';
import { Field } from '@/components/field';
import { Input } from '@/components/ui/input';
import { NativeSelect, NativeSelectOption } from '@/components/ui/native-select';
import { bs } from '@/text/bs';
import { understoodAmount, type DraftProblems, type ExpenseDraft } from './expense-draft';

const text = bs.expenses;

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
            <NativeSelect
              {...field}
              value={draft.currency}
              onChange={(event) => onChange({ currency: currencySchema.parse(event.target.value) })}
            >
              {currencySchema.options.map((currency) => (
                <NativeSelectOption key={currency} value={currency}>
                  {text.currencies[currency]}
                </NativeSelectOption>
              ))}
            </NativeSelect>
          )}
        </Field>
      </div>
      <Field label={text.category} problem={problems.category}>
        {(field) => (
          <NativeSelect
            {...field}
            value={draft.category}
            onChange={(event) => onChange({ category: categorySchema.parse(event.target.value) })}
          >
            <NativeSelectOption value="" disabled>
              {bs.common.choose}
            </NativeSelectOption>
            {categorySchema.options.map((category) => (
              <NativeSelectOption key={category} value={category}>
                {bs.categories[category]}
              </NativeSelectOption>
            ))}
          </NativeSelect>
        )}
      </Field>
      <Field label={text.date} problem={problems.date}>
        {(field) => (
          <Input
            {...field}
            type="date"
            value={draft.date}
            min={EARLIEST_DATE}
            max={todayInSarajevo()}
            onChange={(event) => onChange({ date: event.target.value })}
          />
        )}
      </Field>
    </>
  );
}
