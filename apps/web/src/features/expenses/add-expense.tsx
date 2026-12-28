'use client';

import { calendarDateSchema, EARLIEST_DATE, expensePageSchema, summarySchema, type SpaceSummary } from '@money-tracker/shared';
import { ArrowLeft, PencilLine } from 'lucide-react';
import { useRef, useState } from 'react';
import { Address } from '@/components/app/address';
import { ScreenHeader } from '@/components/app/app-frame';
import { Chip, Composer } from '@/components/app/composer';
import { SectionCard } from '@/components/app/section-card';
import { LinkButton } from '@/components/link-button';
import { ErrorMessage } from '@/components/message';
import { Button } from '@/components/ui/button';
import { RealDetails } from '@/features/details/real-details';
import { useApi } from '@/lib/use-api';
import { useToday } from '@/lib/use-today';
import { bs } from '@/text/bs';
import { AddAside } from './add-aside';
import { MarkWrong } from './mark-wrong';
import { ManualExpense } from './manual-expense';
import { Preview, receivedText } from './preview';
import { SavedExpenses } from './saved-expenses';
import { useSpaceChoice } from './space-choice';
import { useManualExpense } from './use-manual-expense';
import type { Saved } from './use-preview';
import { useTextEntry } from './use-text-entry';
import type { Reading } from './wrong-readings';

/** Text -> preview -> save, with the manual form next to it. What was typed survives every switch. */
export function AddExpense() {
  const spaceChoice = useSpaceChoice();
  const entry = useTextEntry();
  const manual = useManualExpense(spaceChoice.space);
  const [savedFromText, setSavedFromText] = useState<(Saved & { reading: Reading | null }) | null>(null);
  const fieldRef = useRef<HTMLTextAreaElement>(null);
  const { step, text } = entry;
  const saved = step.name === 'text' ? (savedFromText?.expenses ?? null) : step.name === 'manual' && manual.saved ? [manual.saved] : null;

  // "Dodaj trošak za ovaj dan" leads here with the day, and the form opens with it filled in.
  const today = useToday();
  function openOnDay(date: string | null) {
    if (date === null || !calendarDateSchema.safeParse(date).success || date < EARLIEST_DATE || date > today) return;
    manual.change({ date });
    entry.open({ name: 'manual' });
  }

  function addAnother() {
    setSavedFromText(null);
    manual.clearSaved();
    // The manual form focuses its first field itself.
    if (step.name === 'text') requestAnimationFrame(() => fieldRef.current?.focus());
  }

  /** What the person already wrote is never lost: then the example comes after it. */
  function chooseIdea(sentence: string) {
    const own = text.trim();
    entry.changeText(own === '' || bs.add.ideas.list.some(({ write }) => write === own) ? sentence : `${own.replace(/[,;]$/, '')}, ${sentence}`);
    fieldRef.current?.focus();
  }

  return (
    <div className="mx-auto max-w-[560px] lg:max-w-none">
      <Address name="datum" onValue={openOnDay} />
      <ScreenHeader title={bs.expenses.addTitle} />
      <div className="grid grid-cols-1 items-start gap-6 pt-3 lg:grid-cols-[minmax(0,1fr)_23rem] xl:grid-cols-[minmax(0,1fr)_27rem]">
        <div className="flex min-w-0 flex-col gap-4">

          {saved && (
            <SavedExpenses key={saved[0]?.id} expenses={saved} space={spaceChoice.spaces.find(({ id }) => id === saved[0]?.spaceId)}>
              <Button className="h-13! flex-1 rounded-full text-base" onClick={addAnother}>
                {bs.add.another}
              </Button>
              <LinkButton href="/" variant="outline" className="h-13! flex-1 rounded-full text-base">
                {bs.add.home}
              </LinkButton>
            </SavedExpenses>
          )}
          {saved && step.name === 'text' && savedFromText?.reading && <MarkWrong key={`wrong-${saved[0]?.id}`} reading={savedFromText.reading} rows={savedFromText.rows} />}

          {!saved && step.name === 'text' && (
            <>
              <Composer
                main
                fieldRef={fieldRef}
                label={bs.add.text}
                sendLabel={bs.add.read}
                hint={bs.add.textHint}
                examples={bs.add.examples}
                value={text}
                busy={entry.busy}
                onChange={entry.changeText}
                onSubmit={() => void entry.read()}
              >
                <Chip disabled={entry.busy} onClick={() => entry.open({ name: 'manual' })}>
                  <PencilLine className="size-4 text-muted-foreground" aria-hidden /> {bs.add.manual}
                </Chip>
              </Composer>
              <div className="px-3.5">
                <p role="status" className="text-[0.9375rem] leading-6 not-empty:pb-2">
                  {entry.busy && bs.add.readingLong}
                  {step.nothingFound &&
                    (step.nothingFound.received.length > 0 ? `${receivedText(step.nothingFound)} ${bs.add.onlyReceived}` : bs.add.nothingFound)}
                  {/* "dobio 50, kafa 3": the coffee must not disappear silently. */}
                  {step.nothingFound && step.nothingFound.received.length > 0 && step.nothingFound.unusedNumbers.length > 0 && ` ${bs.add.unusedNumbers([...new Set(step.nothingFound.unusedNumbers)].join('; '))}`}
                </p>
                <ErrorMessage error={entry.error} />
                {!entry.busy && !entry.error && !step.nothingFound && (
                  <p aria-hidden className="text-[0.9375rem] leading-6 text-pretty text-muted-foreground">
                    {bs.add.textHint}
                  </p>
                )}
              </div>
              {!entry.busy && !entry.reading && <Ideas text={text} onChoose={chooseIdea} />}
              {/* Nothing was found, or every expense was removed. */}
              {entry.reading && !entry.busy && <MarkWrong reading={entry.reading} rows={null} />}
            </>
          )}

          {step.name === 'preview' && (
            <>
              <YourText text={text} />
              <Preview
                suggestions={step.suggestions}
                spaceChoice={spaceChoice}
                onCancel={() => entry.open({ name: 'text' })}
                onSaved={(result) => {
                  setSavedFromText({ ...result, reading: entry.reading });
                  entry.finish(text);
                }}
              />
            </>
          )}

          {!saved && step.name === 'manual' && (
            <>
              <ErrorMessage error={step.reason} />
              {text.trim() !== '' && <YourText text={text} />}
              <Button variant="ghost" className="-ml-2 gap-2 self-start rounded-full" onClick={() => entry.open({ name: 'text' })}>
                <ArrowLeft aria-hidden /> {bs.add.back}
              </Button>
              <ManualExpense form={manual} spaceChoice={spaceChoice} />
            </>
          )}
        </div>
        {spaceChoice.space && <Beside space={spaceChoice.space} />}
      </div>
    </div>
  );
}

/** What is already written down in the space where the next expense goes. Without an answer it isn't there. */
function Beside({ space }: { space: SpaceSummary }) {
  const today = useToday();
  const summary = useApi(summarySchema, `/spaces/${space.id}/summary`);
  const latest = useApi(expensePageSchema, `/spaces/${space.id}/expenses?limit=5`);
  if (summary.error || latest.error) return null;
  return (
    <RealDetails space={space} canAdd={false}>
      <AddAside summary={summary.data} latest={latest.data?.expenses} showAuthor={space.type === 'group'} today={today} />
    </RealDetails>
  );
}

/** How a sentence can look. For someone who sees an empty field and doesn't know what to write. */
function Ideas({ text, onChoose }: { text: string; onChoose: (sentence: string) => void }) {
  return (
    <SectionCard kind="quiet" title={bs.add.ideas.title} text={bs.add.ideas.text}>
      <ul className="pairs gap-2.5">
        {bs.add.ideas.list.map(({ write, get }) => (
          <li key={write} className="min-w-0">
            <button type="button" aria-pressed={text.trim() === write} onClick={() => onChoose(write)} className="layer press-card lift flex h-full min-h-control w-full cursor-pointer flex-col rounded-[1.25rem] px-4 py-3 text-left outline-none focus-visible:ring-3 focus-visible:ring-ring aria-pressed:outline-2 aria-pressed:outline-mint">
              <span className="text-[1.0625rem] leading-6 font-semibold wrap-anywhere">{write}</span>
              <span className="text-[0.9375rem] leading-5 text-muted-foreground">{get}</span>
            </button>
          </li>
        ))}
      </ul>
    </SectionCard>
  );
}

function YourText({ text }: { text: string }) {
  return (
    <section aria-label={bs.add.yourText} className="layer rounded-[1.75rem] px-5 py-4">
      <h2 className="text-[0.9375rem] text-muted-foreground">{bs.add.yourText}</h2>
      <p className="pt-1 text-lg leading-7 whitespace-pre-wrap wrap-anywhere">{text}</p>
    </section>
  );
}
