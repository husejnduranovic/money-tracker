import { cleanName, formatKm, type Expense } from '@money-tracker/shared';
import { ChevronRight, Pencil } from 'lucide-react';
import { Km } from '@/components/app/amount';
import { CategoryIcon } from '@/components/app/category-icon';
import { bs, dayLabel } from '@/text/bs';

/** The keyboard comes back to this button after an expense closes. The same expense can stand in two lists. */
export const editButtonId = (list: string, id: string) => `uredi-${list}-${id}`;

/**
 * One expense, with a clean name instead of the typed words. In a group it also says who added it. With "today" it
 * also says the day. "plain" is for the page of a category, where the category is known: the day is the title there
 * if the name is too. With "onOpen" the whole row opens it.
 */
export function ExpenseRow({ expense, showAuthor, today, plain = false, buttonId, onOpen }: { buttonId?: string; expense: Expense; showAuthor: boolean; today?: string; plain?: boolean; onOpen?: () => void }) {
  const { item, category, amount, originalAmount, originalCurrency, createdBy, date, canEdit } = expense;
  const name = cleanName(item);
  const author = createdBy ? (createdBy.isMe ? bs.common.me : createdBy.name) : bs.common.formerMember;
  const euros = `${formatKm(originalAmount).replace(' KM', '')} ${bs.expenses.currencies.EUR}`;
  const details = [
    today !== undefined && dayLabel(date, today),
    !plain && bs.categories[category],
    showAuthor && author,
    originalCurrency === 'EUR' && bs.expenses.entered(euros),
  ].filter((detail) => detail !== false);

  const row = (
    <>
      {!plain && <CategoryIcon category={category} />}
      <span className="flex min-w-0 flex-1 flex-wrap items-center justify-between gap-x-3">
        <span className="min-w-0 flex-[1_1_5.5rem]">
          <span className="line-clamp-3 text-[1.0625rem] leading-6 wrap-anywhere">{name}</span>
          <span className="block text-[0.9375rem] leading-5 text-muted-foreground wrap-anywhere">{details.join(' · ')}</span>
        </span>
        <Km amount={amount} className="ml-auto text-right font-medium" />
      </span>
    </>
  );
  if (!onOpen) return <div className="flex items-center gap-3.5 py-3">{row}</div>;
  const Icon = canEdit ? Pencil : ChevronRight;
  return (
    <button
      id={buttonId}
      type="button"
      aria-label={(canEdit ? bs.expenses.editLabel : bs.expenses.openLabel)([name, formatKm(amount), ...details].join(', '))}
      onClick={onOpen}
      className="press-card group flex min-h-control w-full cursor-pointer items-center gap-3.5 rounded-2xl px-4 py-3 text-left outline-none hover:bg-sage/[0.07] focus-visible:ring-3 focus-visible:ring-ring"
    >
      {row}
      <Icon className="size-[18px] shrink-0 text-muted-foreground group-hover:text-mint" aria-hidden />
    </button>
  );
}
