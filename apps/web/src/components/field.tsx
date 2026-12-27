import { useId, type ReactNode } from 'react';
import { Label } from '@/components/ui/label';

export interface FieldProps {
  id: string;
  'aria-invalid': boolean;
  'aria-describedby': string | undefined;
}

/** A label, a form control, and the hint or problem under it, connected for screen readers. */
export function Field({
  label,
  hint,
  problem,
  problemClass = 'text-destructive',
  className = '',
  children,
}: {
  label: string;
  hint?: ReactNode;
  problem?: string;
  problemClass?: string;
  className?: string;
  children: (props: FieldProps) => ReactNode;
}) {
  const id = useId();
  const noteId = `${id}-note`;
  const note = problem ?? hint;
  return (
    <div className={`flex min-w-0 flex-col gap-2 ${className}`}>
      <Label htmlFor={id}>{label}</Label>
      {children({
        id,
        'aria-invalid': problem !== undefined,
        'aria-describedby': note ? noteId : undefined,
      })}
      {note && (
        <p id={noteId} className={`text-sm ${problem ? problemClass : 'text-muted-foreground'}`}>
          {note}
        </p>
      )}
    </div>
  );
}
