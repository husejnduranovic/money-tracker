'use client';

import { ArrowUp, Users } from 'lucide-react';
import { useRef, useState } from 'react';
import { Symbol } from '@/components/public/brand';
import { LinkButton } from '@/components/link-button';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { bs, site } from '@/text/bs';

const text = site.welcome;

/** The proposal for the first screen after the first login. The real app doesn't use it yet. */
export function WelcomePreview() {
  const [sentence, setSentence] = useState('');
  const [note, setNote] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  function write(next: string) {
    setSentence(next);
    setNote(false);
  }

  return (
    <div className="design relative flex min-h-dvh flex-col overflow-x-clip bg-background text-foreground antialiased">
      <div aria-hidden className="absolute inset-0 overflow-clip">
        <div className="glow-ring top-[6.5rem] left-1/2 w-[1100px] -translate-x-1/2 md:top-[2.5rem] md:w-[1700px]" />
      </div>
      <p className="relative flex items-center gap-2.5 px-5 py-5 font-semibold tracking-tight md:px-8">
        <Symbol className="size-8" /> {bs.appName}
      </p>
      <main className="relative mx-auto flex w-full max-w-[620px] flex-1 flex-col justify-center px-4 pt-60 pb-10 text-center md:pt-64">
        <h1 className="text-[2.75rem] leading-[1.04] font-medium tracking-[-0.04em] sm:text-6xl">{text.greeting(site.app.groups.people.amra)}</h1>
        <p className="mx-auto max-w-[36ch] pt-4 text-[17px] leading-7 text-balance text-foreground/80 md:text-lg">{text.text}</p>
        <form
          className="pt-10"
          onSubmit={(event) => {
            event.preventDefault();
            setNote(true);
          }}
        >
          <label htmlFor="prvi-trosak" className="text-lg font-medium">
            {text.ask}
          </label>
          <div className="relative mt-4">
            <Input
              id="prvi-trosak"
              ref={inputRef}
              value={sentence}
              onChange={(event) => write(event.target.value)}
              placeholder={site.app.placeholder}
              autoComplete="off"
              aria-describedby="prvi-trosak-pomoc"
              className="h-15! rounded-full border-mint/40 bg-card pr-16 pl-6 text-[17px] md:text-[17px]"
            />
            <Button type="submit" size="icon" aria-label={bs.add.read} disabled={sentence.trim() === ''} className="absolute top-2 right-2 rounded-full">
              <ArrowUp className="size-5" aria-hidden />
            </Button>
          </div>
          <div className="flex flex-wrap justify-center gap-2.5 pt-4">
            {text.examples.map((example) => (
              <Button
                key={example}
                type="button"
                variant="secondary"
                className="rounded-full border-sage/15 px-5 text-[15px]"
                onClick={() => {
                  write(example);
                  inputRef.current?.focus();
                }}
              >
                {example}
              </Button>
            ))}
          </div>
          <p id="prvi-trosak-pomoc" className="mx-auto max-w-[40ch] pt-4 text-[15px] leading-6 text-pretty text-muted-foreground">
            {text.hint}
          </p>
          <p role="status" className="text-[15px] text-[#f0e2b0] not-empty:pt-3">
            {note && text.note}
          </p>
        </form>
        <p className="mx-auto mt-10 flex max-w-[44ch] items-center gap-3 text-left text-[15px] leading-6 text-foreground/80">
          <Users className="size-5 shrink-0 text-mint" aria-hidden /> {text.group}
        </p>
        <LinkButton href="/design" className="mx-auto mt-4 bg-transparent px-5 text-[15px] text-foreground hover:bg-muted">
          {text.later}
        </LinkButton>
      </main>
    </div>
  );
}
