import { cutCode, formatKm, savingOf, type PlannedCut } from '@money-tracker/shared';
import { Minus, Plus } from 'lucide-react';
import { useId } from 'react';
import { Km } from '@/components/app/amount';
import { CategoryIcon, categoryLight } from '@/components/app/category-icon';
import { CutDetails, ShowExpenses } from '@/features/details/contents';
import { DetailsSlot } from '@/features/details/details';
import { Switch } from '@/features/expenses/month-parts';
import { cn } from '@/lib/utils';
import { bs, cutName, habitChange } from '@/text/bs';

const text = bs.savings;
const step = 'raised press grid size-[min(2.75rem,18cqi)] shrink-0 place-items-center rounded-full bg-(--raise) outline-none focus-visible:ring-3 focus-visible:ring-ring disabled:opacity-40';

/** One possible cut, with a control for how far to go. */
export function CutRow({ planned: { cut, less, saving }, onChange }: { planned: PlannedCut; onChange: (less: number) => void }) {
  const id = useId();
  const name = cutName(cut);
  const now = cut.kind === 'habit' ? habitChange(cut.times!, cut.times! - less) : cut.kind === 'category' ? (cut.usual ? text.aboveUsual(formatKm(cut.amount), formatKm(cut.usual)) : text.newHere(formatKm(cut.amount))) : text.everyMonth(formatKm(cut.amount));
  const detailsId = `prijedlog-${cutCode(cut.id)}`;
  return (
    <li className="tile @container flex min-w-0 flex-col rounded-[1.5rem] p-4 @3xl/cuts:last:odd:col-span-2 sm:p-5" style={{ ['--tint' as string]: categoryLight(cut.category) }}>
      <div className="flex items-start gap-3.5">
        <CategoryIcon category={cut.category} size="tile" />
        <div className="flex min-w-0 flex-1 flex-wrap items-start justify-between gap-x-4">
          <div className="min-w-0 flex-[1_1_8rem]">
            <h3 id={id} className="text-[1.0625rem] leading-6 font-semibold wrap-anywhere xl:text-[1.125rem]">
              {name}
            </h3>
            <p className="text-[0.9375rem] leading-6 text-pretty text-muted-foreground">{now}</p>
          </div>
          <p className={cn('ml-auto text-right transition-colors', saving === 0 && 'text-muted-foreground')}>
            <Km amount={saving} className="text-[1.25rem] leading-7 font-semibold xl:text-[1.5rem] xl:tracking-[-0.02em]" />
            <span className="block text-[0.875rem] leading-5 text-muted-foreground">{text.aMonth}</span>
          </p>
        </div>
      </div>
      {cut.kind === 'subscription' ? (
        <Switch
          label={text.howFar(name)}
          value={less > 0 ? 'without' : 'keep'}
          options={[
            { value: 'keep', label: text.keep },
            { value: 'without', label: text.without },
          ]}
          onChange={(value) => onChange(value === 'without' ? 1 : 0)}
          className="mt-auto translate-y-1.5"
        />
      ) : (
        <div className="mt-auto flex pt-3 items-center gap-3">
          <button type="button" className={step} disabled={less === 0} aria-label={text.lessCut(name)} onClick={() => onChange(less - 1)}>
            <Minus className="size-5" aria-hidden />
          </button>
          <input
            type="range"
            min={0}
            max={cut.max}
            value={less}
            aria-label={text.howFar(name)}
            aria-valuetext={`${cut.kind === 'habit' ? `${now}, ` : ''}${formatKm(saving)} ${text.aMonth}`}
            onChange={(event) => onChange(Number(event.target.value))}
            className="slide min-w-0 flex-1"
            style={{ ['--part' as string]: `${(less * 100) / cut.max}%` }}
          />
          <button type="button" className={step} disabled={less === cut.max} aria-label={text.moreCut(name)} onClick={() => onChange(less + 1)}>
            <Plus className="size-5" aria-hidden />
          </button>
        </div>
      )}
      <div className="flex justify-end pt-2">
        <ShowExpenses id={detailsId} name={name} />
      </div>
      <DetailsSlot className="inset mt-3 rounded-[1.25rem] p-4 pt-2.5">
        {(open) => open === detailsId && <CutDetails code={cutCode(cut.id)} name={name} words={cut.kind === 'habit' ? [bs.details.habit(formatKm(savingOf(cut, 1)))] : cut.usual ? [bs.details.usualOfCut(formatKm(cut.usual))] : []} />}
      </DetailsSlot>
    </li>
  );
}
