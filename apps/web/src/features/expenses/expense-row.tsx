import { formatDate, formatKm, type Expense } from '@money-tracker/shared';
import { Pencil, Trash2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { bs } from '@/text/bs';

/** One expense. In a group it also says who added it. */
export function ExpenseRow({
  expense,
  showAuthor,
  showDate = false,
  onEdit,
  onDelete,
}: {
  expense: Expense;
  showAuthor: boolean;
  showDate?: boolean;
  onEdit?: () => void;
  onDelete?: () => void;
}) {
  const { item, category, amount, originalAmount, originalCurrency, createdBy, date } = expense;
  const author = createdBy ? (createdBy.isMe ? bs.common.me : createdBy.name) : bs.common.formerMember;
  const euros = `${formatKm(originalAmount).replace(' KM', '')} ${bs.expenses.currencies.EUR}`;
  const details = [
    showDate && formatDate(date),
    bs.categories[category],
    showAuthor && author,
    originalCurrency === 'EUR' && bs.expenses.entered(euros),
  ].filter((detail) => detail !== false);

  return (
    <div className="flex items-center gap-2 py-2">
      <div className="min-w-0 flex-1">
        <p className="font-medium wrap-anywhere">{item}</p>
        <p className="text-sm text-muted-foreground wrap-anywhere">{details.join(' · ')}</p>
      </div>
      <p className="font-medium whitespace-nowrap tabular-nums">{formatKm(amount)}</p>
      {onEdit && onDelete && expense.canEdit && (
        <div className="flex">
          <Button
            variant="ghost"
            size="icon"
            aria-label={bs.expenses.editLabel(item)}
            onClick={onEdit}
          >
            <Pencil aria-hidden />
          </Button>
          <Button
            variant="ghost"
            size="icon"
            aria-label={bs.expenses.deleteLabel(item)}
            onClick={onDelete}
          >
            <Trash2 aria-hidden />
          </Button>
        </div>
      )}
    </div>
  );
}
