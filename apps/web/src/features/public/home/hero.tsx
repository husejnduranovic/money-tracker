import { formatKm } from '@money-tracker/shared';
import { SideNav } from '@/components/app/app-nav';
import { Phone, Picture, Window } from '@/components/app/frames';
import { Row } from '@/components/app/rows';
import { PillLink } from '@/components/public/pill-link';
import { Replay } from '@/components/public/replay';
import { EntryPicture } from '@/features/demo/app-shell';
import { decemberExpenses, YESTERDAY, type DemoExpense } from '@/features/demo/data';
import { HomeView } from '@/features/demo/home-view';
import { bs, site } from '@/text/bs';
import { GoogleButton } from '../google-button';

const text = site.home.hero;

const typed: DemoExpense[] = [
  { id: 'kafa', date: YESTERDAY, item: site.demo.items.coffee, category: 'drinks', amount: 200 },
  { id: 'burek', date: YESTERDAY, item: site.demo.items.burek, category: 'food', amount: 500 },
];
// Without today's coffee, so that the two new expenses come first in the list.
const expenses = [...decemberExpenses.filter(({ date }) => date <= YESTERDAY), ...typed];

export function Hero() {
  return (
    <section className="relative">
      <Glow />
      <div className="relative mx-auto max-w-[1200px] px-4 pt-14 text-center md:px-8 md:pt-24">
        <h1 className="text-[3rem] leading-[1.02] font-medium tracking-[-0.045em] text-balance min-[400px]:text-[3.4rem] sm:text-7xl lg:text-[5.75rem]">
          {text.title[0]}
          <br />
          <span className="text-sage/80">{text.title[1]}</span>
        </h1>
        <p className="mx-auto max-w-[44ch] pt-6 text-[17px] leading-7 text-pretty text-foreground/80 md:text-xl md:leading-8">{text.text}</p>
        <div className="flex flex-col items-center justify-center gap-3 pt-8 sm:flex-row">
          <GoogleButton className="max-sm:w-full max-sm:max-w-80" />
          <PillLink href="/demo" className="max-sm:w-full max-sm:max-w-80">
            {site.cta.demo}
          </PillLink>
        </div>
      </div>
      <div className="relative mx-auto max-w-[1200px] px-4 pt-14 md:px-8 md:pt-32">
        <Replay>
          <Picture label={text.picture} className="relative block h-[600px] md:h-[620px]">
            <Window title={bs.nav.home} className="fade-bottom absolute top-0 left-0 h-[560px] w-full md:h-[620px] md:w-[88%] xl:w-[84%]">
              <div className="flex">
                <SideNav pages={['home', 'expenses', 'add', 'groups', 'profile']} current="home" links={{}} className="hidden h-[640px] w-52 shrink-0 xl:flex" />
                <div className="relative w-full p-5 md:min-w-[720px] lg:min-w-0 xl:pr-12">
                  <HomeView expenses={expenses} budget="no" highlight={2} entry={<EntryPicture />} seeAll={<p className="py-3.5 text-center text-[15px] font-medium">{site.app.seeAll}</p>} />
                </div>
              </div>
            </Window>
            <Phone className="absolute top-14 left-1/2 h-[540px] w-[278px] -translate-x-1/2 md:top-16 md:right-0 xl:-right-14 md:left-auto md:translate-x-0">
              <AddPicture />
            </Phone>
          </Picture>
        </Replay>
      </div>
    </section>
  );
}

/** The phone: the sentence is typed, the two expenses appear, and "Sačuvaj" is pressed. */
function AddPicture() {
  return (
    <div className="relative flex h-full flex-col px-4 pt-10 pb-4">
      <div className="absolute inset-x-0 top-0 h-[360px]" style={{ background: 'var(--glow)' }} />
      <p className="relative text-xl font-semibold tracking-tight">{bs.nav.add}</p>
      <div className="relative mt-4 h-28 rounded-2xl border border-mint/50 bg-ink/70 p-3.5 text-[17px]">
        <span className="flex items-center">
          <span className="typed inline-block max-w-60 overflow-hidden whitespace-nowrap">{text.sentence}</span>
          <span className="caret inline-block h-5 w-0.5 shrink-0 bg-mint" />
        </span>
      </div>
      <p className="appear relative pt-5 pb-1 text-[13px] text-muted-foreground" style={{ ['--wait' as string]: '3s' }}>
        {site.demo.preview}
      </p>
      <div className="relative flex flex-col gap-2.5">
        {[...typed].reverse().map(({ id, item, category, amount }, index) => (
          <div key={id} className="appear" style={{ ['--wait' as string]: `${3.15 + index * 0.35}s` }}>
            <Row small category={category} title={item} detail={site.app.yesterday} amount={amount} className="piece px-3.5 py-3" />
          </div>
        ))}
      </div>
      <div className="appear relative mt-auto" style={{ ['--wait' as string]: '3.9s' }}>
        <p className="flex justify-between px-1 pb-3 text-[15px] font-medium tabular-nums">
          <span>{site.app.total}</span> {formatKm(700)}
        </p>
        <p className="press grid h-12 place-items-center rounded-full bg-primary text-[16px] font-medium text-primary-foreground" style={{ ['--wait' as string]: '4.7s' }}>
          {bs.common.save}
        </p>
      </div>
    </div>
  );
}

/** The curved glow behind the picture: a huge ring, with thin rings around it. */
function Glow() {
  return (
    <div aria-hidden className="absolute inset-0 overflow-clip">
      <div className="absolute inset-x-0 top-0 h-[420px] bg-[radial-gradient(60%_100%_at_50%_0%,--alpha(var(--moss)/90%),transparent)]" />
      <div className="absolute top-[20.5rem] left-1/2 w-[1180px] -translate-x-1/2 md:top-[17rem] md:w-[2200px]">
        <div className="glow-ring inset-0" />
        <div className="thin-ring inset-[-5%]" />
        <div className="thin-ring inset-[1%]" />
        <div className="thin-ring inset-[7%]" />
        <div className="aspect-square" />
      </div>
      <div className="absolute inset-x-0 bottom-0 h-64 bg-linear-to-t from-ink to-transparent" />
    </div>
  );
}
