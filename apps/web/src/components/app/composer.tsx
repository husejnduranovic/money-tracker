'use client';

import { ArrowUp, LoaderCircle } from 'lucide-react';
import { useEffect, useId, useRef, useState, type ReactNode, type Ref } from 'react';
import { cn } from '@/lib/utils';

const movementIsOff = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

/** Types the examples one after another and stops at the last one. Without movement it is just the first example. */
function useTypedExamples(examples: readonly string[], still: boolean): string {
  const first = examples[0] ?? '';
  const [shown, setShown] = useState(first);
  useEffect(() => {
    if (still || examples.length < 2 || movementIsOff()) return;
    let index = 0;
    let length = first.length;
    let erasing = true;
    let timer = setTimeout(step, 1800);
    function step() {
      length += erasing ? -1 : 1;
      const example = examples[index] ?? '';
      setShown(example.slice(0, length));
      let wait = erasing ? 22 : 55;
      if (erasing && length === 0) {
        erasing = false;
        index += 1;
        wait = 250;
      } else if (!erasing && length === example.length) {
        if (index === examples.length - 1) return;
        erasing = true;
        wait = 1600;
      }
      timer = setTimeout(step, wait);
    }
    return () => clearTimeout(timer);
  }, [examples, first, still]);
  return still ? first : shown;
}

/**
 * The large field for a sentence: slightly sunken, an example that types itself, small chips and a round button.
 * "locked" is for the demo, where the sentence is written by the page.
 */
export function Composer({
  value,
  onChange,
  onSubmit,
  label,
  sendLabel,
  examples,
  hint,
  busy = false,
  locked = false,
  caret = false,
  compact = false,
  main = false,
  fieldRef,
  className,
  children,
}: {
  value: string;
  onChange?: (value: string) => void;
  onSubmit: () => void;
  label: string;
  sendLabel: string;
  examples: readonly string[];
  hint?: ReactNode;
  busy?: boolean;
  locked?: boolean;
  /** A caret behind the text while the page is typing. */
  caret?: boolean;
  /** One line high while it is empty, where more stands below it. */
  compact?: boolean;
  /** The main card of its page: light and raised, instead of sunken. */
  main?: boolean;
  fieldRef?: Ref<HTMLTextAreaElement>;
  className?: string;
  /** The chips, in the row with the button. */
  children?: ReactNode;
}) {
  const id = useId();
  const [focused, setFocused] = useState(false);
  const example = useTypedExamples(examples, focused || value !== '');
  const formRef = useRef<HTMLFormElement>(null);

  return (
    <form
      ref={formRef}
      noValidate
      className={cn('flex flex-col p-2', main ? 'main-card pastel bg-pastel-mint has-[textarea:focus-visible]:outline-3 has-[textarea:focus-visible]:outline-offset-3 has-[textarea:focus-visible]:outline-pale' : 'well has-[textarea:focus-visible]:border-mint/60 has-[textarea:focus-visible]:ring-3 has-[textarea:focus-visible]:ring-mint/25', className)}
      onSubmit={(event) => {
        event.preventDefault();
        onSubmit();
      }}
    >
      <label htmlFor={id} className="px-3.5 pt-2.5 text-[0.9375rem] text-muted-foreground">
        {label}
      </label>
      <div className="relative flex grow flex-col">
        <textarea
          ref={fieldRef}
          id={id}
          rows={1}
          value={value}
          placeholder={example}
          readOnly={busy || locked} // what comes out must match what is written here
          aria-describedby={hint ? `${id}-hint` : undefined}
          onFocus={() => setFocused(true)}
          onBlur={() => setFocused(false)}
          onChange={(event) => onChange?.(event.target.value)}
          onKeyDown={(event) => {
            if (event.key === 'Enter' && (event.ctrlKey || event.metaKey)) {
              event.preventDefault();
              formRef.current?.requestSubmit();
            }
          }}
          className={cn(
            compact ? 'min-h-12' : main ? 'min-h-36 lg:min-h-44' : 'min-h-[5.25rem]',
            'field-sizing-content block max-h-72 w-full grow resize-none bg-transparent px-3.5 pt-1.5 pb-2 text-xl leading-8 tracking-[-0.01em] outline-none placeholder:text-muted-foreground md:text-[1.375rem]',
          )}
        />
        {caret && (
          <p aria-hidden className="pointer-events-none absolute inset-0 px-3.5 pt-1.5 text-xl leading-8 tracking-[-0.01em] whitespace-pre-wrap text-transparent md:text-[1.375rem]">
            {value}
            <span className="caret ml-px inline-block h-6 w-0.5 translate-y-1 bg-mint" />
          </p>
        )}
      </div>
      <div className="flex min-h-12 flex-wrap items-center gap-1.5 pl-1.5">
        {children}
        <button
          type="submit"
          aria-label={sendLabel}
          disabled={busy || value.trim() === ''}
          className="ml-auto grid size-12 shrink-0 place-items-center rounded-full bg-primary text-primary-foreground outline-none enabled:main-button press focus-visible:ring-3 focus-visible:ring-ring disabled:raised disabled:bg-(--raise) disabled:text-foreground/75"
        >
          {busy ? <LoaderCircle className="size-5 motion-safe:animate-spin" aria-hidden /> : <ArrowUp className="size-5.5" strokeWidth={2.4} aria-hidden />}
        </button>
      </div>
      {hint && (
        <p id={`${id}-hint`} className="sr-only">
          {hint}
        </p>
      )}
    </form>
  );
}

/** A small chip. It looks small, but the part that can be tapped is 44 px high. */
export function Chip({ active = false, className, children, ...props }: React.ComponentProps<'button'> & { active?: boolean }) {
  return (
    <button type="button" {...props} className={cn('press group flex h-control shrink-0 items-center outline-none disabled:opacity-50', className)}>
      <span
        className={cn(
          'raised flex h-9 items-center gap-1.5 rounded-full border border-transparent bg-(--raise) px-3.5 text-[0.9375rem] whitespace-nowrap text-foreground/90 group-hover:border-mint/50 group-focus-visible:ring-3 group-focus-visible:ring-ring',
          active && 'border-mint/50 bg-mint/15 text-foreground',
        )}
      >
        {children}
      </span>
    </button>
  );
}
