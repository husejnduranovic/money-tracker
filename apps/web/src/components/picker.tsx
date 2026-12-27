'use client';

import { Select } from '@base-ui/react/select';
import { Check, ChevronDown, X } from 'lucide-react';
import { useRef, type ReactNode } from 'react';
import type { FieldProps } from '@/components/field';
import { cn } from '@/lib/utils';
import { bs } from '@/text/bs';

export interface PickerOption<Value extends string> {
  value: Value;
  label: string;
  icon?: ReactNode;
  /** A second line, for example who sees a space. */
  hint?: string;
}

/**
 * Our dropdown, instead of the one from the browser. On a phone a panel comes up from the bottom, on a computer a
 * small menu opens under the field. Both are the same list, so the keyboard works the same: arrows, Home, End, the
 * first letters of a name, Enter and Escape. The look of the two is in the classes "sheet-place" and "sheet".
 */
export function Picker<Value extends string>({
  title,
  value,
  options,
  onChange,
  chip = false,
  className,
  ...field
}: Partial<FieldProps> & {
  /** What is being chosen. Shown at the top of the panel on a phone. */
  title: string;
  /** Empty text, when it isn't one of the options, means that nothing is chosen yet. */
  value: Value | '';
  options: PickerOption<Value>[];
  onChange: (value: Value) => void;
  /** A small pill beside a title, not a field in a form. */
  chip?: boolean;
  className?: string;
}) {
  const actions = useRef<Select.Root.Actions>(null);
  const chosen = options.find((option) => option.value === value);
  return (
    <Select.Root actionsRef={actions} value={chosen ? chosen.value : null} onValueChange={(next) => next !== null && onChange(next)}>
      <Select.Trigger
        {...field}
        aria-label={chip ? `${title}: ${chosen?.label ?? bs.common.choose}` : undefined}
        className={cn(
          'flex h-control min-w-0 cursor-pointer items-center gap-2.5 text-left text-base outline-none select-none focus-visible:ring-3 focus-visible:ring-ring/50 aria-invalid:border-destructive aria-invalid:ring-3 aria-invalid:ring-destructive/20',
          chip ? 'raised press max-w-44 rounded-full bg-secondary pr-3.5 pl-4 font-medium sm:max-w-72' : 'w-full rounded-lg border border-input bg-field sunken px-3 hover:border-ring/60 focus-visible:border-ring',
          className,
        )}
      >
        {!chip && chosen?.icon}
        <span className={cn('min-w-0 flex-1 truncate', !chosen && 'text-muted-foreground')}>{chosen?.label ?? bs.common.choose}</span>
        <ChevronDown className="size-4 shrink-0 text-muted-foreground" aria-hidden />
      </Select.Trigger>
      <Select.Portal>
        <Select.Backdrop className="sheet-backdrop" />
        <Select.Positioner alignItemWithTrigger={false} align={chip ? 'end' : 'start'} sideOffset={8} collisionPadding={12} className="sheet-place">
          <Select.Popup className="sheet sm:min-w-[max(var(--anchor-width),13rem)]">
            <SheetTitle title={title} onClose={() => actions.current?.close()} />
            <Select.List className="min-h-0 overflow-y-auto overscroll-contain p-2 outline-none sm:max-h-[min(var(--available-height),26rem)] sm:p-1.5">
              {options.map(({ value: one, label, icon, hint }) => (
                <Select.Item
                  key={one}
                  value={one}
                  label={label}
                  className="flex min-h-14 cursor-pointer items-center gap-3.5 rounded-2xl px-3 py-1.5 text-[1.0625rem] leading-6 outline-none select-none data-highlighted:bg-sage/12 data-selected:font-semibold sm:min-h-11 sm:gap-3 sm:rounded-xl sm:px-2.5 sm:text-base"
                >
                  {icon}
                  <span className="min-w-0 flex-1">
                    <Select.ItemText className="block wrap-anywhere">{label}</Select.ItemText>
                    {hint && <span className="block text-sm leading-5 font-normal text-muted-foreground">{hint}</span>}
                  </span>
                  <span className="grid size-6 shrink-0 place-items-center">
                    <Select.ItemIndicator className="grid size-6 place-items-center rounded-full bg-mint text-ink">
                      <Check className="size-4" strokeWidth={3} aria-hidden />
                    </Select.ItemIndicator>
                  </span>
                </Select.Item>
              ))}
            </Select.List>
          </Select.Popup>
        </Select.Positioner>
      </Select.Portal>
    </Select.Root>
  );
}

/** The title and the button to close a panel, only on a phone. The keyboard closes it with Escape. */
export function SheetTitle({ title, onClose }: { title: string; onClose: () => void }) {
  return (
    <div className="flex items-center justify-between pt-3 pr-3 pl-5 sm:hidden">
      <p className="text-[1.1875rem] leading-6 font-semibold">{title}</p>
      <button type="button" tabIndex={-1} aria-label={bs.common.close} onClick={onClose} className="grid size-control place-items-center raised press rounded-full bg-secondary text-muted-foreground">
        <X className="size-5" aria-hidden />
      </button>
    </div>
  );
}
