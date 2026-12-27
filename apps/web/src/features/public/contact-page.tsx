import { Bug, Lightbulb, Mail, MessageSquareQuote, ShieldCheck, UserRound } from 'lucide-react';
import { PillLink } from '@/components/public/pill-link';
import { Heading, Section } from '@/components/public/section';
import { site } from '@/text/bs';

const text = site.contact;
const ICONS = [Bug, MessageSquareQuote, Lightbulb, UserRound];

export function ContactPage() {
  return (
    <Section lit className="pt-14 md:pt-24">
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-[1fr_1.25fr] lg:items-end lg:gap-16">
        <Heading as="h1" lines={text.title} className="lg:pb-6">
          <p className="max-w-[34ch] pt-6 text-[1.0625rem] leading-7 text-pretty text-foreground/80 md:text-xl md:leading-8">{text.text}</p>
        </Heading>
        <div className="panel min-h-[320px] p-6 md:p-10">
          <div aria-hidden className="absolute top-[46%] left-1/2 w-[900px] -translate-x-1/2">
            <div className="glow-ring inset-0" />
            <div className="aspect-square" />
          </div>
          <div className="relative">
            <p className="flex items-center gap-2.5 text-[0.9375rem] text-muted-foreground">
              <Mail className="size-4" aria-hidden /> {text.email}
            </p>
            <p className="mt-3 w-fit rounded-xl border border-dashed border-note-line bg-note px-4 py-3 text-xl font-medium tracking-[-0.02em] text-note-text md:text-[1.75rem] md:leading-9">[{text.placeholder}]</p>
            <p className="max-w-[40ch] pt-4 text-[0.9375rem] leading-6 text-pretty text-foreground/80">{text.placeholderNote}</p>
          </div>
        </div>
      </div>

      <h2 className="pt-20 pb-8 text-[1.75rem] leading-9 font-bold tracking-[-0.025em] md:pt-28 md:text-4xl">{text.topicsTitle}</h2>
      <ul className="grid grid-cols-1 gap-x-12 md:grid-cols-2">
        {text.topics.map(({ title, text: words }, index) => {
          const Icon = ICONS[index] ?? Mail;
          return (
            <li key={title} className="reveal flex gap-5 border-t border-sage/15 py-7">
              <span className="grid size-12 shrink-0 place-items-center rounded-full bg-mint/12 text-mint">
                <Icon className="size-5" aria-hidden />
              </span>
              <div>
                <h3 className="text-xl font-bold tracking-[-0.015em]">{title}</h3>
                <p className="max-w-[46ch] pt-1.5 text-[1.0625rem] leading-7 text-pretty text-muted-foreground">{words}</p>
              </div>
            </li>
          );
        })}
      </ul>

      <div className="mt-8 flex flex-col gap-6 rounded-[1.75rem] border border-sage/15 bg-sage/[0.04] p-6 md:flex-row md:items-center md:justify-between md:p-8">
        <p className="flex items-center gap-4 text-[1.0625rem] leading-7">
          <ShieldCheck className="size-6 shrink-0 text-mint" aria-hidden /> {text.safe}
        </p>
        <PillLink href="/kako-radi#pitanja" className="shrink-0">
          {text.before}
        </PillLink>
      </div>
    </Section>
  );
}
