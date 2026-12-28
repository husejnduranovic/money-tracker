'use client';

import { calendarDateSchema, cleanName, formatKm } from '@money-tracker/shared';
import { useEffect, useState } from 'react';
import { Address } from '@/components/app/address';
import { Chip, Composer } from '@/components/app/composer';
import { LinkButton } from '@/components/link-button';
import { Button } from '@/components/ui/button';
import { AddAside } from '@/features/expenses/add-aside';
import { ResultCard } from '@/features/expenses/result-card';
import { SavedCard } from '@/features/expenses/saved-card';
import { useRows } from '@/features/expenses/use-rows';
import { BudgetSentence } from '@/features/budget/budget-why';
import { TodaySentence } from '@/features/home/today-notes';
import { bs, site } from '@/text/bs';
import { answers, type Answer } from './answers';
import { demoSpaces, newestFirst, sum, summaryOf, TODAY, type DemoExpense, type DemoSpaceId } from './data';
import { DEMO_LINKS, DemoFrame } from './demo-frame';
import { DemoManual } from './demo-manual';
import { useDemo } from './demo-provider';

const text = site.demo;
/** The longest sentence doesn't fit in one row. It still comes with "Još jedan primjer". */
const chips = answers.filter(({ sentence }) => sentence !== text.sentences.friday);

/** The page writes a ready sentence, and its ready answer appears. No AI is called. */
export function DemoAdd() {
  const { all, expenses, goals, spaceId, add } = useDemo();
  const [answer, setAnswer] = useState(answers[0]!);
  const [round, setRound] = useState(0); // the same example can be played again
  const [saved, setSaved] = useState<{ expenses: DemoExpense[]; spaceId: DemoSpaceId; before: number } | null>(null);
  // "Dodaj trošak za ovaj dan" leads here with the day.
  const [day, setDay] = useState<string | null>(null);
  const onDay = (date: string | null) => setDay(calendarDateSchema.safeParse(date).success && date! <= TODAY ? date : null);
  const monthOfSpace = (id: DemoSpaceId) => summaryOf(all, id).month;

  function play(next: Answer) {
    setDay(null);
    setAnswer(next);
    setSaved(null);
    setRound(round + 1);
  }

  const after = saved && summaryOf(all, saved.spaceId, undefined, goals);

  return (
    <DemoFrame current="add" title={day ? bs.expenses.addTitle : text.addTitle}>
      <Address name="datum" onValue={onDay} />
      <div className="grid grid-cols-1 items-start gap-6 pt-3 lg:grid-cols-[minmax(0,1fr)_23rem] xl:grid-cols-[minmax(0,1fr)_27rem]">
        {saved && after ? (
          <SavedCard
            items={saved.expenses.map(({ item }) => cleanName(item)).join(', ')}
            total={formatKm(sum(saved.expenses))}
            space={demoSpaces.find(({ id }) => id === saved.spaceId)?.name ?? ''}
            monthHref="/demo/troskovi?prikaz=dani"
            budget={<BudgetSentence id="budzet-sacuvano" budget={after.budget!} today={TODAY} className="inset rounded-[1.125rem] px-4 py-3" />}
            month={{ from: saved.before, to: after.month }}
            today={after.comparedToday && <TodaySentence compared={after.comparedToday} />}
          >
            <LinkButton href={DEMO_LINKS.home} className="h-13! flex-1 rounded-full text-base">
              {text.seeHome}
            </LinkButton>
            <Button variant="outline" className="h-13! flex-1 rounded-full text-base" onClick={() => play(answers[(answers.indexOf(answer) + 1) % answers.length]!)}>
              {text.another}
            </Button>
          </SavedCard>
        ) : day ? (
          <DemoManual
            key={day}
            date={day}
            onSave={(input) => {
              setSaved({ expenses: add([input]), spaceId, before: monthOfSpace(spaceId) });
            }}
          />
        ) : (
          <Example
            key={round}
            answer={answer}
            first={round === 0}
            onPlay={play}
            onSave={(rows) => {
              setSaved({ expenses: add(rows), spaceId, before: monthOfSpace(spaceId) });
            }}
          />
        )}
        <AddAside summary={summaryOf(all, spaceId, undefined, goals)} latest={newestFirst(expenses).slice(0, 5)} showAuthor={spaceId !== 'privatno'} today={TODAY} />
      </div>
    </DemoFrame>
  );
}

function Example({ answer, first, onPlay, onSave }: { answer: Answer; first: boolean; onPlay: (answer: Answer) => void; onSave: (inputs: Parameters<ReturnType<typeof useDemo>['add']>[0]) => void }) {
  const [length, setLength] = useState(0);
  const [shown, setShown] = useState(false);
  const { sentence } = answer;

  useEffect(() => {
    if (shown) return;
    const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const written = still || length >= sentence.length;
    const timer = setTimeout(
      () => {
        if (!written) setLength(length + 1);
        else {
          setLength(sentence.length);
          setShown(true);
        }
      },
      still ? 0 : written ? 450 : length === 0 ? 500 : 45,
    );
    return () => clearTimeout(timer);
  }, [length, sentence, shown]);

  return (
    <div className="flex min-w-0 flex-col gap-3">
      <Composer
        label={text.chosen}
        sendLabel={text.show}
        examples={[site.app.placeholder]}
        hint={text.own}
        value={sentence.slice(0, length)}
        locked
        compact
        caret={!shown}
        busy={false}
        onSubmit={() => {
          setLength(sentence.length);
          setShown(true);
        }}
      >
        <p className="pl-2 text-[0.875rem] leading-5 text-muted-foreground">{text.own}</p>
      </Composer>
      {/* One row. On a phone it can be moved sideways, and the chip cut at the edge shows that. */}
      <div data-scroll role="group" aria-label={text.choose} className="-mx-4 flex gap-2 overflow-x-auto px-4 [scrollbar-width:none] sm:mx-0 sm:px-0">
        {chips.filter((one) => one !== answer).map((one) => (
          <Chip key={one.sentence} onClick={() => onPlay(one)}>
            {one.sentence}
          </Chip>
        ))}
      </div>
      {shown && <DemoResult answer={answer} scroll={!first} onSave={onSave} />}
    </div>
  );
}

function DemoResult({ answer, scroll, onSave }: { answer: Answer; scroll: boolean; onSave: Parameters<typeof Example>[0]['onSave'] }) {
  const rows = useRows(answer.expenses);
  return (
    <ResultCard
      rows={rows}
      today={TODAY}
      text={text.previewText}
      scroll={scroll}
      onSave={() => {
        const inputs = rows.check();
        if (inputs) onSave(inputs);
        return inputs !== null;
      }}
    />
  );
}
