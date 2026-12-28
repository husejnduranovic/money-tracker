'use client';

import { Dialog } from '@base-ui/react/dialog';
import type { Category, Details } from '@money-tracker/shared';
import { ChevronRight, X } from 'lucide-react';
import Link from 'next/link';
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode, type RefObject } from 'react';
import { Address } from '@/components/app/address';
import type { ExpenseActions } from '@/features/expenses/use-editor';
import { useWide } from '@/lib/use-wide';
import { cn } from '@/lib/utils';
import { bs } from '@/text/bs';

// Every number and every part of a chart can be tapped, and shows what it is made of. This is the one way it works
// everywhere: "Opens" lies over the thing that can be tapped, and "DetailsSlot" is the place where its details come.
// On a phone they come in a panel from the bottom. On a computer they open in their place on the page.
//
// What is open stands in the address (?detalji=...). So the back button closes it, and a reload keeps it.

const NAME = 'detalji';

export interface Loaded {
  /** Empty while it loads. */
  data?: Details;
  error?: unknown;
  retry: () => void;
}
export interface Query {
  from: string;
  until: string;
  category?: Category;
}

/** Where the expenses come from. The real app asks the API, the demo looks into its own memory. */
export interface DetailsSource {
  today: string;
  /** Nothing can be older than this day. */
  first: string;
  /** In a group each expense says who added it. */
  showAuthor: boolean;
  useExpenses: (query: Query) => Loaded;
  /** The expenses behind one suggested cut on Uštedi, by its cutCode. */
  useCut: (code: string) => Loaded;
  actions: ExpenseActions;
  /** The form with this day filled in. Left out where that form is already open. */
  addHref?: (date: string) => string;
  /** The whole day on Troškovi, from the page of a category. */
  dayHref: (date: string) => string;
}

interface DetailsState extends DetailsSource {
  open: string | null;
  /** "address" changes something else in the address with it, such as the month. */
  show: (id: string, address?: Record<string, string | null>) => void;
  close: () => void;
  /** What was tapped. After closing, the keyboard is back there. */
  opener: RefObject<HTMLElement | null>;
}

const DetailsContext = createContext<DetailsState | null>(null);

/** Null in the pictures on the public pages: nothing can be tapped there, so nothing looks like it either. */
export const useDetails = () => useContext(DetailsContext);

/** True if this page added the open details to the history, so that "back" closes them. */
const wasOpenedHere = () => (window.history.state as { opened?: boolean } | null)?.opened === true;

export function DetailsProvider({ source, children }: { source: DetailsSource; children: ReactNode }) {
  const [open, setOpen] = useState<string | null>(null);
  const opener = useRef<HTMLElement | null>(null);
  const isClosing = useRef(false);

  const show = useCallback((id: string, address: Record<string, string | null> = {}) => {
    const url = new URL(window.location.href);
    const isOpen = url.searchParams.has(NAME);
    for (const [name, value] of Object.entries(address)) {
      if (value === null) url.searchParams.delete(name);
      else url.searchParams.set(name, value);
    }
    url.searchParams.set(NAME, id);
    // From one day to the next is still one step back.
    if (isOpen) return window.history.replaceState({ opened: wasOpenedHere() }, '', url);
    opener.current = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    window.history.pushState({ opened: true }, '', url);
  }, []);

  const close = useCallback(() => {
    if (isClosing.current) return; // two steps back would leave the page
    if (wasOpenedHere()) {
      isClosing.current = true;
      return window.history.back();
    }
    const url = new URL(window.location.href);
    url.searchParams.delete(NAME);
    window.history.replaceState(null, '', url);
  }, []);

  // After closing, the keyboard is back where it was.
  const wasOpen = useRef(false);
  useEffect(() => {
    isClosing.current = false;
    if (open === null && wasOpen.current) {
      requestAnimationFrame(() => {
        if (document.activeElement === document.body && opener.current?.isConnected) opener.current.focus({ preventScroll: true });
      });
    }
    wasOpen.current = open !== null;
  }, [open]);

  const state = useMemo(() => ({ ...source, open, show, close, opener }), [source, open, show, close]);
  return (
    <DetailsContext value={state}>
      <Address name={NAME} onValue={setOpen} />
      {children}
    </DetailsContext>
  );
}

/**
 * Lies over everything inside the nearest "can-open" (theme.css), so the whole area can be tapped and gets its look:
 * lighter under the mouse, and with a line around it while it is open. "label" is what a screen reader says.
 */
export function Opens({ id, label }: { id: string; label: string }) {
  const details = useDetails();
  if (!details) return null;
  const isOpen = details.open === id;
  return <button type="button" aria-label={label} aria-expanded={isOpen} onClick={() => (isOpen ? details.close() : details.show(id))} className="opens" />;
}

/** The same look for what leads to another page. */
export function OpensPage({ href, label }: { href: string; label: string }) {
  return <Link href={href} aria-label={label} draggable={false} className="opens" />;
}

/** The sign that something can be tapped. Only where it really can. */
export function OpensMark({ show = false, className }: { /** For links, which work without details. */ show?: boolean; className?: string }) {
  const details = useDetails();
  return details || show ? <ChevronRight className={cn('size-[18px] shrink-0 text-muted-foreground', className)} strokeWidth={2.4} aria-hidden /> : null;
}

const InPanel = createContext(false);

/** The place for the details of something. "children" gives them for an id that belongs here, otherwise null. */
export function DetailsSlot({ className, children }: { /** How it looks on the page of a computer. */ className?: string; children: (id: string) => ReactNode }) {
  const details = useDetails();
  const isWide = useWide();
  const placeRef = useRef<HTMLElement>(null);
  const [lastId, setLastId] = useState<string | null>(null);
  const now = details?.open != null ? children(details.open) : null;
  const isOpen = now !== null && now !== undefined && now !== false;
  if (isOpen && details!.open !== lastId) setLastId(details!.open);

  // Only as far as needed to see them, and never so far that what was tapped is gone.
  useEffect(() => {
    const place = isOpen && isWide ? placeRef.current : null;
    if (!place) return;
    const { top, bottom } = place.getBoundingClientRect();
    const hidden = bottom + 24 - window.innerHeight;
    if (hidden > 0) window.scrollBy?.({ top: Math.min(hidden, Math.max(0, top - 300)), behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
  }, [isOpen, isWide]);

  // Escape closes, only in the place where the details are: a page can have two providers, and both would go back.
  // The panel on a phone does this itself.
  const close = details?.close;
  useEffect(() => {
    if (!isOpen || !isWide || !close) return;
    const onKey = (event: KeyboardEvent) => {
      const isBusy = event.defaultPrevented || document.querySelector('[role="alertdialog"], [role="dialog"]') !== null;
      if (event.key === 'Escape' && !isBusy && !(event.target instanceof Element && event.target.closest('form'))) close();
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [isOpen, isWide, close]);

  if (!details) return null;
  if (isWide) {
    return isOpen ? (
      <section ref={placeRef} data-details className={cn('fade-in @container min-w-0', className)}>
        {now}
      </section>
    ) : null;
  }
  // A tap beside the panel or Escape never throws away an open form. Its own buttons and the X still close it.
  const isEditing = () => document.querySelector('.sheet-place.sheet form') !== null;
  return (
    <Dialog.Root open={isOpen} onOpenChange={(next) => !next && !isEditing() && details.close()}>
      <Dialog.Portal>
        <Dialog.Backdrop className="sheet-backdrop" />
        <Dialog.Popup className="sheet-place sheet" finalFocus={details.opener}>
          <InPanel value>{/* While it slides away it still shows the same. */ now ?? (lastId !== null && children(lastId))}</InPanel>
        </Dialog.Popup>
      </Dialog.Portal>
    </Dialog.Root>
  );
}

/** The title, the button to close, and the content. The title stays when the content of a panel scrolls. */
export function DetailsFrame({ title, detail, steady = false, children }: { title: string; detail?: string; /** The panel keeps its height, so that its buttons don't move when the content changes. */ steady?: boolean; children: ReactNode }) {
  const details = useDetails()!;
  const isInPanel = useContext(InPanel);
  const heading = 'text-[1.1875rem] leading-6 font-semibold tracking-[-0.01em] text-balance';
  return (
    <>
      <div className={cn('flex items-start justify-between gap-3', isInPanel && 'pt-3 pr-3 pl-5')}>
        <div className="min-w-0 pt-2.5">
          {isInPanel ? <Dialog.Title className={heading}>{title}</Dialog.Title> : <h3 className={heading}>{title}</h3>}
          {detail && <p className="pt-0.5 text-[0.9375rem] leading-5 text-pretty text-muted-foreground">{detail}</p>}
        </div>
        <button type="button" aria-label={bs.common.close} onClick={details.close} className="raised press grid size-control shrink-0 place-items-center rounded-full bg-secondary text-muted-foreground outline-none hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring">
          <X className="size-5" aria-hidden />
        </button>
      </div>
      <div className={cn('@container min-w-0', isInPanel && 'min-h-0 overflow-y-auto overscroll-contain px-5 pb-4', isInPanel && steady && 'h-[62dvh]')}>{children}</div>
    </>
  );
}
