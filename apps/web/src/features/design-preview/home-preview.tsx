'use client';

import { ArrowUp } from 'lucide-react';
import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { AppShell } from '@/features/demo/app-shell';
import { decemberExpenses } from '@/features/demo/data';
import { HomeView } from '@/features/demo/home-view';
import { bs, site } from '@/text/bs';

/** The proposal for Početna, with everything the finished app will show. Nothing is saved. */
export function HomePreview() {
  return (
    <AppShell title={bs.nav.home} detail={site.app.todayLong} current="home" pages={['home', 'expenses', 'add', 'groups', 'profile']} links={{ home: '/design' }}>
      <HomeView
        expenses={decemberExpenses}
        budget="yes"
        entry={<Entry />}
        seeAll={
          <Button variant="ghost" className="h-[52px]! w-full text-[17px] @3xl:h-control! @3xl:text-[15px]">
            {site.app.seeAll}
          </Button>
        }
      />
    </AppShell>
  );
}

function Entry() {
  const [text, setText] = useState('');
  const [note, setNote] = useState(false);
  return (
    <form
      className="relative"
      onSubmit={(event) => {
        event.preventDefault();
        setNote(true);
      }}
    >
      <Input
        value={text}
        onChange={(event) => {
          setText(event.target.value);
          setNote(false);
        }}
        aria-label={bs.nav.add}
        placeholder={site.app.placeholder}
        autoComplete="off"
        className="h-[52px]! rounded-full bg-card pr-14 pl-5 text-[17px] md:text-[17px]"
      />
      {text.trim() !== '' && (
        <Button type="submit" size="icon" aria-label={bs.nav.add} className="absolute top-1 right-1 rounded-full">
          <ArrowUp className="size-5" aria-hidden />
        </Button>
      )}
      <p role="status" className="text-center text-[15px] text-muted-foreground not-empty:pt-3">
        {note && site.app.onlyLook}
      </p>
    </form>
  );
}
