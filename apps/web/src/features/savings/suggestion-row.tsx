import { cutCode, formatKm, savingOf } from '@money-tracker/shared';
import { Check, Minus, Plus, RotateCcw, X } from 'lucide-react';
import { useId, useRef } from 'react';
import { CategoryIcon, categoryLight } from '@/components/app/category-icon';
import { Button } from '@/components/ui/button';
import { CutDetails, ShowExpenses } from '@/features/details/contents';
import { DetailsSlot } from '@/features/details/details';
import { cn } from '@/lib/utils';
import { acceptedSentence, bs, cutName, stepLabel, suggestionSentence, targetOf, unbroken } from '@/text/bs';
import type { Answer, Suggestion } from './use-choices';

const text = bs.savings;
const step = 'raised press grid size-[min(2.75rem,40cqi)] shrink-0 place-items-center rounded-full bg-(--raise) outline-none focus-visible:ring-3 focus-visible:ring-ring disabled:opacity-40';

/** One suggestion as one full sentence, with what can be changed about it and two answers. Once answered it is one line. */
export function SuggestionRow({ suggestion, onChange, onAnswer }: { suggestion: Suggestion; onChange: (less: number) => void; onAnswer: (answer: Answer) => void }) {
  const { cut, less, answer } = suggestion;
  const id = useId();
  const row = useRef<HTMLLIElement>(null);
  const name = cutName(cut);
  const detailsId = `prijedlog-${cutCode(cut.id)}`;
  const isSubscription = cut.kind === 'subscription';
  // The button that was tapped disappears, so the keyboard goes on to what stands in its place.
  const decide = (next: Answer) => {
    onAnswer(next);
    requestAnimationFrame(() => row.current?.querySelector<HTMLElement>('[data-answer]')?.focus({ preventScroll: true }));
  };

  if (answer !== 'open') {
    const isYes = answer === 'yes';
    return (
      <li ref={row} aria-labelledby={id} className="inset flex min-w-0 flex-wrap items-center gap-x-3 gap-y-1 rounded-[1.5rem] py-2 pr-2 pl-4">
        <span aria-hidden className={cn('grid size-7 shrink-0 place-items-center rounded-full', isYes ? 'bg-primary text-primary-foreground' : 'bg-muted text-muted-foreground')}>
          {isYes ? <Check className="size-4" strokeWidth={3} /> : <X className="size-4" strokeWidth={2.5} />}
        </span>
        <div className="min-w-0 flex-[1_1_11rem] py-1">
          <p id={id} className={cn('text-[1rem] leading-6 text-pretty wrap-anywhere', isYes ? 'font-medium' : 'text-muted-foreground')}>
            {isYes ? unbroken(acceptedSentence(suggestion)) : (isSubscription ? text.kept : text.skipped)(name)}
          </p>
          {isYes && isSubscription && <p className="text-[0.9375rem] leading-5 text-pretty text-muted-foreground">{text.cancelNote}</p>}
        </div>
        <Button data-answer variant="ghost" className="ml-auto rounded-full text-muted-foreground" aria-label={text.undoLabel(name)} onClick={() => decide('open')}>
          <RotateCcw aria-hidden /> {text.undo}
        </Button>
      </li>
    );
  }

  return (
    <li ref={row} aria-labelledby={id} className="tile @container flex min-w-0 flex-col rounded-[1.5rem] p-4 @max-[14rem]:p-2.5 sm:p-5" style={{ ['--tint' as string]: categoryLight(cut.category) }}>
      <div className="flex items-start gap-3.5">
        <CategoryIcon category={cut.category} size="tile" className="@max-[17rem]:hidden" />
        <p id={id} aria-live="polite" className="min-w-0 flex-1 text-[1.0625rem] leading-7 font-medium text-pretty wrap-anywhere sm:text-[1.125rem]">
          {unbroken(suggestionSentence(suggestion))}
          {cut.isRest && cut.category !== 'other' && <span className="block text-[0.9375rem] leading-6 font-normal text-muted-foreground">{text.restNote(bs.categories[cut.category])}</span>}
        </p>
      </div>
      {!isSubscription && (
        <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 pt-4">
          <p className="text-[0.9375rem] leading-5 text-muted-foreground @max-[21rem]:sr-only">{text.fromNow}</p>
          {/* Minus and plus change exactly the number between them: how often, or how much, from now on. */}
          <div className="inset ml-auto flex min-w-0 items-center gap-2 rounded-full p-1 @max-[21rem]:w-full @max-[13rem]:flex-wrap @max-[13rem]:justify-between @max-[13rem]:rounded-[1.375rem]">
            <button type="button" className={step} disabled={less === cut.max} aria-label={stepLabel(cut, 'manje')} onClick={() => onChange(less + 1)}>
              <Minus className="size-5" aria-hidden />
            </button>
            <span className="min-w-[9.5rem] flex-1 px-1 text-center text-[1rem] leading-5 font-semibold tabular-nums @max-[21rem]:min-w-0 @max-[13rem]:order-first @max-[13rem]:basis-full @max-[13rem]:py-1">{unbroken(targetOf(suggestion))}</span>
            <button type="button" className={step} disabled={less === 1} aria-label={stepLabel(cut, 'više')} onClick={() => onChange(less - 1)}>
              <Plus className="size-5" aria-hidden />
            </button>
          </div>
        </div>
      )}
      <div className="flex flex-wrap gap-2.5 pt-4">
        {isSubscription ? (
          <>
            <Button data-answer variant="outline" className="h-auto! min-h-control min-w-0 flex-[1_1_min(8rem,100%)] px-3 rounded-full py-2 whitespace-normal" aria-describedby={id} onClick={() => decide('no')}>
              {text.keepIt}
            </Button>
            <Button className="h-auto! min-h-control min-w-0 flex-[1_1_min(8rem,100%)] px-3 rounded-full py-2 whitespace-normal" aria-describedby={id} onClick={() => decide('yes')}>
              {text.cancelIt}
            </Button>
          </>
        ) : (
          <>
            <Button data-answer className="h-auto! min-h-control min-w-0 flex-[1_1_min(8rem,100%)] px-3 rounded-full py-2" aria-label={text.acceptLabel(name)} onClick={() => decide('yes')}>
              {text.accept}
            </Button>
            <Button variant="outline" className="h-auto! min-h-control min-w-0 flex-[1_1_min(8rem,100%)] px-3 rounded-full py-2" aria-label={text.skipLabel(name)} onClick={() => decide('no')}>
              {text.skip}
            </Button>
          </>
        )}
      </div>
      {isSubscription && <p className="pt-3 text-[0.9375rem] leading-5 text-pretty text-muted-foreground">{text.cancelNote}</p>}
      <div className="-mb-2 flex justify-end pt-1 @max-[13rem]:justify-start">
        <ShowExpenses id={detailsId} name={name} />
      </div>
      <DetailsSlot className="inset mt-3 rounded-[1.25rem] p-4 pt-2.5">
        {(open) => open === detailsId && <CutDetails code={cutCode(cut.id)} name={name} words={cut.kind === 'habit' ? [bs.details.habit(formatKm(savingOf(cut, 1)))] : cut.usual ? [bs.details.usualOfCut(formatKm(cut.usual))] : []} />}
      </DetailsSlot>
    </li>
  );
}
