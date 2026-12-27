'use client';

import { createContext, useCallback, useContext, useMemo, useRef, useState, type Dispatch, type ReactNode, type SetStateAction } from 'react';

interface EntryText {
  text: string;
  setText: Dispatch<SetStateAction<string>>;
  /** Sent from Početna: "Dodaj trošak" reads the text as soon as it opens. */
  askToRead: () => void;
  /** True once after askToRead. */
  takeRequest: () => boolean;
}

const EntryTextContext = createContext<EntryText | null>(null);

/**
 * The sentence in the large field. Početna and "Dodaj trošak" share it, so it survives moving between them.
 * It is only in the memory of the open page, never in the address, because addresses end up in logs.
 */
export function EntryTextProvider({ children }: { children: ReactNode }) {
  const [text, setText] = useState('');
  const requested = useRef(false);
  const askToRead = useCallback(() => {
    requested.current = true;
  }, []);
  const takeRequest = useCallback(() => {
    const before = requested.current;
    requested.current = false;
    return before;
  }, []);
  const value = useMemo(() => ({ text, setText, askToRead, takeRequest }), [text, askToRead, takeRequest]);
  return <EntryTextContext value={value}>{children}</EntryTextContext>;
}

export function useEntryText(): EntryText {
  const entry = useContext(EntryTextContext);
  if (!entry) throw new Error('useEntryText needs an EntryTextProvider');
  return entry;
}
