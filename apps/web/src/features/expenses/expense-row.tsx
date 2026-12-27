import { formatKm, type Expense } from '@money-tracker/shared';
import { Pencil, Trash2 } from 'lucide-react';
import { Km } from '@/components/app/amount';
import { CategoryIcon } from '@/components/app/category-icon';
import { Button } from '@/components/ui/button';
import { bs, dayLabel } from '@/text/bs';

/** One expense. In a group it also says who added it. With "today" it also says the day. */
export function ExpenseRow({
  expense,
  showAuthor,
  today,
  onEdit,
  onDelete,
}: {
  expense: Expense;
  showAuthor: boolean;
  today?: string;
  onEdit?: () => void;
  onDelete?: () => void;
}) {
  const { item, category, amount, originalAmount, originalCurrency, createdBy, date } = expense;
  const author = createdBy ? (createdBy.isMe ? bs.common.me : createdBy.name) : bs.common.formerMember;
  const euros = `${formatKm(originalAmount).replace(' KM', '')} ${bs.expenses.currencies.EUR}`;
  const details = [
    today !== undefined && dayLabel(date, today),
    bs.categories[category],
    showAuthor && author,
    originalCurrency === 'EUR' && bs.expenses.entered(euros),
  ].filter((detail) => detail !== false);

  return (
    <div className="flex items-center gap-3.5 py-3">
      <CategoryIcon category={category} />
      <div className="flex min-w-0 flex-1 flex-wrap items-center justify-between gap-x-3">
        <div className="min-w-0 flex-[1_1_5.5rem]">
          <p className="line-clamp-3 text-[1.0625rem] leading-6 wrap-anywhere">{item}</p>
          <p className="text-[0.9375rem] leading-5 text-muted-foreground wrap-anywhere">{details.join(' · ')}</p>
        </div>
        <Km amount={amount} className="ml-auto text-right font-medium" />
      </div>
      {onEdit && onDelete && expense.canEdit && (
        <div className="-mr-2 flex max-sm:flex-col">
          <Button variant="ghost" size="icon" className="rounded-full text-muted-foreground" aria-label={bs.expenses.editLabel(item)} onClick={onEdit}>
            <Pencil aria-hidden />
          </Button>
          <Button variant="ghost" size="icon" className="rounded-full text-muted-foreground" aria-label={bs.expenses.deleteLabel(item)} onClick={onDelete}>
            <Trash2 aria-hidden />
          </Button>
        </div>
      )}
    </div>
  );
}
