import { formatDate } from '@money-tracker/shared';
import { SideNav } from '@/components/app/app-nav';
import { ComposerPicture } from '@/components/app/composer-picture';
import { Phone, Picture, Window } from '@/components/app/frames';
import { PillLink } from '@/components/public/pill-link';
import { Replay } from '@/components/public/replay';
import { demoExpenses, TODAY, YESTERDAY, type DemoExpense } from '@/features/demo/data';
import { DemoHomeView } from '@/features/demo/home-picture';
import { toDemoExpense } from '@/features/demo/list';
import { bs, site } from '@/text/bs';
import { GoogleButton } from '../google-button';
import { ResultPicture, YESTERDAY_ROWS } from '../pictures';

const text = site.home.hero;

const typed: DemoExpense[] = [
  toDemoExpense({ item: site.demo.items.coffee, category: 'drinks', date: YESTERDAY, amount: 200, currency: 'BAM' }, 'kafa'),
  toDemoExpense({ item: site.demo.items.burek, category: 'food', date: YESTERDAY, amount: 500, currency: 'BAM' }, 'burek'),
];
// Without today's coffee, so that the two new expenses come first in the list.
const expenses = [...demoExpenses.filter(({ date }) => date < TODAY), ...typed];

export function Hero() {
  return (
    <section className="relative">
      <Glow />
      <div className="relative mx-auto max-w-[1200px] px-4 pt-14 text-center md:px-8 md:pt-24">
        <h1 className="text-[min(3rem,14.5vw)] leading-[1.02] font-bold tracking-[-0.045em] text-balance min-[400px]:text-[min(3.4rem,14.5vw)] sm:text-7xl lg:text-[5.75rem]">
          {text.title[0]}
          <br />
          <span className="text-sage/80">{text.title[1]}</span>
        </h1>
        <p className="mx-auto max-w-[44ch] pt-6 text-[1.0625rem] leading-7 text-pretty text-foreground/80 md:text-xl md:leading-8">{text.text}</p>
        <div className="flex flex-col items-center justify-center gap-3 pt-8 sm:flex-row">
          <GoogleButton className="max-sm:w-full max-sm:max-w-80" />
          <PillLink href="/demo" className="max-sm:w-full max-sm:max-w-80">
            {site.cta.demo}
          </PillLink>
        </div>
      </div>
      <div className="relative mx-auto max-w-[1200px] px-4 pt-14 md:px-8 md:pt-32">
        <Replay>
          <Picture label={text.picture} className="relative block h-[560px] md:h-[620px]">
            <Window title={bs.nav.home} className="fade-bottom absolute top-0 left-0 hidden md:block md:h-[620px] md:w-[88%] xl:w-[84%]">
              <div className="flex">
                <SideNav pages={['home', 'expenses', 'add', 'savings', 'profile']} current="home" links={{}} className="hidden h-[640px] w-52 shrink-0 xl:flex" />
                <div className="relative w-full p-5 md:min-w-[720px] lg:min-w-0 xl:pr-12">
                  <DemoHomeView all={expenses} arriving={2} entry={<ComposerPicture>{site.app.placeholder}</ComposerPicture>} />
                </div>
              </div>
            </Window>
            <Phone className="absolute top-0 left-1/2 h-[556px] w-[290px] -translate-x-1/2 md:top-10 md:right-0 xl:-right-14 md:left-auto md:translate-x-0">
              <AddPicture />
            </Phone>
          </Picture>
        </Replay>
      </div>
    </section>
  );
}

/** The phone: the sentence is typed, the card with two expenses appears, and "Sačuvaj" is pressed. */
function AddPicture() {
  return (
    <div className="relative flex h-full flex-col px-3 pt-9 pb-3">
      <div className="absolute inset-x-0 top-0 h-[360px] opacity-80" style={{ background: 'var(--glow)' }} />
      <p className="relative px-1.5 pb-3 text-xl font-semibold tracking-tight">{bs.nav.add}</p>
      <ComposerPicture filled small className="relative">
        <span className="flex items-center text-foreground">
          <span className="typed inline-block max-w-60 overflow-hidden whitespace-nowrap">{text.sentence}</span>
          <span className="caret inline-block h-5 w-0.5 shrink-0 bg-mint" />
        </span>
      </ComposerPicture>
      <ResultPicture narrow rows={YESTERDAY_ROWS.map((row) => ({ ...row, detail: formatDate(YESTERDAY) }))} waits={{ card: '3s', press: '4.7s' }} className="relative mt-3" />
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
