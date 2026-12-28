import { formatKm, isRentOrBill, type Summary } from '@money-tracker/shared';
import { ReceiptText } from 'lucide-react';
import { Km } from '@/components/app/amount';
import { bs, monthName } from '@/text/bs';
import { ListDetails } from './contents';
import { Opens, OpensMark, useDetails } from './details';
import { daysOf } from './month-details';

const FIXED = 'racuni';

/** Under "Dan po dan": what the bars leave out, as one line. "Stanarina i računi: 780,00 KM" */
export function FixedLine({ fixedDays }: { fixedDays: number[] }) {
  const canOpen = useDetails() !== null;
  const amount = fixedDays.reduce((sum, one) => sum + one, 0);
  if (amount === 0) return null;
  return (
    <div className="can-open -mx-3 flex min-h-control items-center gap-2.5 rounded-2xl px-3 py-2 text-[1rem] leading-6">
      <ReceiptText className="size-5 shrink-0 text-muted-foreground" aria-hidden />
      <p className="flex min-w-0 flex-1 flex-wrap justify-between gap-x-3">
        {bs.details.fixed} <Km amount={amount} className="ml-auto font-semibold" />
      </p>
      {canOpen && <OpensMark className="-mr-1.5" />}
      {canOpen && <Opens id={FIXED} label={`${bs.details.fixed}: ${formatKm(amount)}`} />}
    </div>
  );
}

export function fixedDetails(id: string, { month }: Pick<Summary['selected'], 'month'>, today: string) {
  return id === FIXED ? <ListDetails title={bs.details.fixed} detail={monthName(month)} parts={[{ label: '', query: daysOf(month, today), only: isRentOrBill }]} /> : null;
}
