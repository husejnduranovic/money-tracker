'use client';

import { todayInSarajevo } from '@money-tracker/shared';
import { useState } from 'react';
import { ConfirmDialog } from '@/components/confirm-dialog';
import { Button } from '@/components/ui/button';
import { forgetWrongReadings, wrongReadings } from '@/features/expenses/wrong-readings';
import { useMe } from '@/features/session/session';
import { saveFile } from '@/lib/save-file';
import { bs } from '@/text/bs';

/** The marked sentences as a file for the evals. Only the owner sees this. */
export function WrongList() {
  const { id } = useMe();
  const [list, setList] = useState(() => wrongReadings(id));
  const [deleting, setDeleting] = useState(false);
  // Read again at the tap: another tab may have marked one since.
  const download = () => {
    const now = wrongReadings(id);
    setList(now);
    void saveFile(`pogresno-procitano-${todayInSarajevo()}.json`, `${JSON.stringify(now, null, 2)}\n`, 'application/json');
  };
  return (
    <>
      <p className="text-[0.9375rem] leading-6 text-muted-foreground">{bs.wrong.text}</p>
      <p className="font-medium">{bs.wrong.count(list.length)}</p>
      {list.length > 0 && (
        <div className="flex flex-wrap gap-2">
          <Button variant="outline" onClick={download}>
            {bs.wrong.download}
          </Button>
          <Button variant="ghost" onClick={() => setDeleting(true)}>
            {bs.wrong.delete}
          </Button>
        </div>
      )}
      <ConfirmDialog
        open={deleting}
        onClose={() => setDeleting(false)}
        title={bs.wrong.deleteTitle}
        text={bs.wrong.deleteWarning}
        confirmLabel={bs.wrong.delete}
        onConfirm={() => {
          forgetWrongReadings(id);
          setList([]);
          return Promise.resolve();
        }}
      />
    </>
  );
}
