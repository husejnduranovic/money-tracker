import { cleanName, formatKm, type Expense } from '@money-tracker/shared';
import { Pencil } from 'lucide-react';
import { Km } from '@/components/app/amount';
import { CategoryIcon } from '@/components/app/category-icon';
import { bs, dayLabel } from '@/text/bs';

/** The keyboard comes back to this button after the fields of an expense close. */
export const editButtonId = (id: string) => `uredi-${id}`;

/** One expense. In a group it also says who added it. With "today" it also says the day. With "onEdit" the whole row opens its fields. */
export function ExpenseRow({ expense, showAuthor, today, onEdit }: { expense: Expense; showAuthor: boolean; today?: string; onEdit?: () => void }) {
  const { id, item, category, amount, originalAmount, originalCurrency, createdBy, date } = expense;
  const name = cleanName(item);
  const author = createdBy ? (createdBy.isMe ? bs.common.me : createdBy.name) : bs.common.formerMember;
  const euros = `${formatKm(originalAmount).replace(' KM', '')} ${bs.expenses.currencies.EUR}`;
  const details = [
    today !== undefined && dayLabel(date, today),
    bs.categories[category],
    showAuthor && author,
    originalCurrency === 'EUR' && bs.expenses.entered(euros),
  ].filter((detail) => detail !== false);

  const row = (
    <>
      <CategoryIcon category={category} />
      <span className="flex min-w-0 flex-1 flex-wrap items-center justify-between gap-x-3">
        <span className="min-w-0 flex-[1_1_5.5rem]">
          <span className="line-clamp-3 text-[1.0625rem] leading-6 wrap-anywhere">{name}</span>
          <span className="block text-[0.9375rem] leading-5 text-muted-foreground wrap-anywhere">{details.join(' · ')}</span>
        </span>
        <Km amount={amount} className="ml-auto text-right font-medium" />
      </span>
    </>
  );
  if (!onEdit) return <div className="flex items-center gap-3.5 py-3">{row}</div>;
  return (
    <button
      id={editButtonId(id)}
      type="button"
      aria-label={bs.expenses.editLabel([name, formatKm(amount), ...details].join(', '))}
      onClick={onEdit}
      className="press-card group flex w-full cursor-pointer items-center gap-3.5 rounded-2xl px-4 py-3 text-left outline-none hover:bg-sage/[0.07] focus-visible:ring-3 focus-visible:ring-ring"
    >
      {row}
      <Pencil className="size-[18px] shrink-0 text-muted-foreground group-hover:text-mint" aria-hidden />
    </button>
  );
}
