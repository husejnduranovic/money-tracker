'use client';

import { adviceSchema, savingsSchema, spaceSummarySchema, type Savings } from '@money-tracker/shared';
import { Sparkles } from 'lucide-react';
import { useState } from 'react';
import { ScreenHeader } from '@/components/app/app-frame';
import { ErrorMessage, LoadError, Skeleton } from '@/components/message';
import { Button } from '@/components/ui/button';
import { spaceName, useCurrentSpace, useMe } from '@/features/session/session';
import { SpaceList } from '@/features/session/space-list';
import { useSwitchSpace } from '@/features/session/use-switch-space';
import { RealDetails } from '@/features/details/real-details';
import { failureCode, request } from '@/lib/api';
import { refreshSpace, useApi } from '@/lib/use-api';
import { useToday } from '@/lib/use-today';
import { bs } from '@/text/bs';
import { AdviceCard, SavingsView } from './savings-view';
import type { Plan } from './use-plan';

const text = bs.savings;
const EXPLAIN_TIMEOUT_MS = 32_000; // the API has 25 seconds for it

export function SavingsScreen() {
  const { spaces } = useMe();
  const space = useCurrentSpace();
  const today = useToday();
  const { change: changeSpace, error: switchError } = useSwitchSpace();
  const { data, error, mutate } = useApi(savingsSchema, `/spaces/${space.id}/savings`);
  return (
    <RealDetails space={space}>
      <ScreenHeader title={text.title} detail={space.type === 'private' ? bs.spaces.privateHint : bs.spaces.groupHint}>
        <SpaceList spaces={spaces.map((one) => ({ ...one, name: spaceName(one) }))} currentId={space.id} onChange={changeSpace} />
      </ScreenHeader>
      <ErrorMessage error={switchError} />
      {!data ? (
        error ? (
          <LoadError error={error} retry={() => void mutate()} />
        ) : (
          <div className="flex flex-col gap-5 pt-3">
            <span className="pulse block h-64 rounded-[1.75rem] bg-muted" />
            <div className="layer rounded-[1.5rem] px-4">
              <Skeleton rows={5} />
            </div>
          </div>
        )
      ) : (
        <SavingsView
          key={`${space.id} ${data.goal}`}
          savings={data}
          spaceName={spaceName(space)}
          today={today}
          onGoal={
            space.isOwner
              ? async (savingsGoal) => {
                  await request(spaceSummarySchema, `/spaces/${space.id}`, 'PATCH', { savingsGoal });
                  await refreshSpace(space.id); // the goal also changes the budget for today
                }
              : undefined
          }
          explain={(plan) => <Explanation spaceId={space.id} savings={data} plan={plan} onExplained={() => mutate()} />}
        />
      )}
    </RealDetails>
  );
}

/** "Objasni mi plan". Without an answer the plan stays exactly as it is. */
function Explanation({ spaceId, savings: { advice }, plan, onExplained }: { spaceId: string; savings: Savings; plan: Plan; onExplained: () => Promise<unknown> }) {
  const [state, setState] = useState<'idle' | 'busy' | keyof typeof text.explainProblems>('idle');
  if (advice && plan.isExplained) return <AdviceCard advice={advice} plan={plan} />;

  async function explain() {
    setState('busy');
    try {
      await request(adviceSchema, `/spaces/${spaceId}/advice`, 'POST', { choices: plan.choices }, EXPLAIN_TIMEOUT_MS);
      // The server counted everything again. Load that too, so that the words never stand beside older numbers.
      await onExplained();
      plan.reset(); // from now on the explained plan is the starting one
      setState('idle');
    } catch (error) {
      const code = failureCode(error);
      setState(code in text.explainProblems ? (code as keyof typeof text.explainProblems) : 'ai_failed');
    }
  }

  return (
    <div className="layer-high flex flex-col items-start gap-x-6 gap-y-3 rounded-[1.75rem] p-5 sm:flex-row sm:items-center sm:p-6">
      <Button className="h-13! main-button w-full shrink-0 rounded-full px-7 text-base sm:w-auto" disabled={state === 'busy' || plan.choices.length === 0} onClick={() => void explain()}>
        <Sparkles aria-hidden /> {state === 'busy' ? text.explaining : text.explain}
      </Button>
      <p role="status" className="max-w-[60ch] text-[1rem] leading-6 text-pretty text-muted-foreground">
        {state === 'idle' ? text.explainNote : state === 'busy' ? text.explainWait : <span className="text-foreground">{text.explainProblems[state]}</span>}
      </p>
    </div>
  );
}
