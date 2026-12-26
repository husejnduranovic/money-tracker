'use client';

import type { ReactNode } from 'react';
import {
  AlertDialog,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import { Button } from '@/components/ui/button';
import { useAction } from '@/lib/use-action';
import { bs } from '@/text/bs';
import { ErrorMessage } from './message';

/** Asks before something important. Stays open and shows the error if the action fails. */
export function ConfirmDialog({
  open,
  onClose,
  title,
  text,
  confirmLabel,
  busyLabel,
  destructive = true,
  disabled = false,
  onConfirm,
  children,
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  text: string;
  confirmLabel: string;
  busyLabel?: string;
  destructive?: boolean;
  disabled?: boolean;
  onConfirm: () => Promise<void>;
  children?: ReactNode;
}) {
  const { busy, error, run, clearError } = useAction();

  function close() {
    if (busy) return;
    clearError();
    onClose();
  }

  async function confirm() {
    if (await run(onConfirm)) onClose();
  }

  return (
    <AlertDialog open={open} onOpenChange={(next) => !next && close()}>
      <AlertDialogContent className="max-h-[90dvh] w-[calc(100%-2rem)] overflow-y-auto">
        <form
          className="grid gap-4"
          onSubmit={(event) => {
            event.preventDefault();
            if (!disabled) void confirm();
          }}
        >
          <AlertDialogHeader>
            <AlertDialogTitle>{title}</AlertDialogTitle>
            <AlertDialogDescription>{text}</AlertDialogDescription>
          </AlertDialogHeader>
          {children}
          <ErrorMessage error={error} />
          <AlertDialogFooter>
            <AlertDialogCancel type="button" disabled={busy}>
              {bs.common.cancel}
            </AlertDialogCancel>
            <Button
              type="submit"
              variant={destructive ? 'destructive' : 'default'}
              disabled={busy || disabled}
            >
              {busy ? (busyLabel ?? confirmLabel) : confirmLabel}
            </Button>
          </AlertDialogFooter>
        </form>
      </AlertDialogContent>
    </AlertDialog>
  );
}
