import { ArrowRight, Plus } from 'lucide-react';
import type { ReactNode } from 'react';
import { PillLink } from '@/components/public/pill-link';
import { Heading, Section } from '@/components/public/section';
import { site } from '@/text/bs';
import { Closing } from './home/public-home';
import { CategoryRingPicture, PreviewPicture, SentencePicture, TypedPicture } from './pictures';

const text = site.how;

export function HowPage() {
  const pictures: ReactNode[] = [
    <TypedPicture key="1" />,
    <SentencePicture key="2" />,
    <PreviewPicture
      key="3"
      className="mx-auto max-w-[440px]"
      rows={[
        { item: site.demo.items.pizza, amount: 1400 },
        { item: site.demo.items.juice, amount: 600 },
      ]}
    />,
    <div key="4" className="piece py-7">
      <CategoryRingPicture className="px-4" />
    </div>,
  ];
  return (
    <>
      <Section lit arc className="pt-14 md:pt-24">
        <Heading as="h1" lines={text.title}>
          <p className="max-w-[44ch] pt-6 text-[17px] leading-7 text-pretty text-foreground/80 md:text-xl md:leading-8">{text.intro}</p>
        </Heading>
        {/* One line runs through all four steps. */}
        <ol className="relative flex flex-col gap-16 before:absolute before:top-6 before:bottom-0 before:left-[27px] before:w-px before:bg-linear-to-b before:from-mint before:via-teal before:to-transparent md:gap-28 lg:before:left-1/2">
          {text.steps.map(({ title, text: words }, index) => (
            <li key={title} className="reveal relative grid grid-cols-1 gap-7 pl-20 lg:grid-cols-2 lg:items-center lg:gap-36 lg:pl-0">
              <span aria-hidden className="absolute top-0 left-0 grid size-14 place-items-center rounded-full border border-mint/50 bg-[#10201a] text-xl font-semibold text-pale tabular-nums shadow-[0_0_0_8px_var(--ink)] lg:top-1/2 lg:left-1/2 lg:-translate-1/2">
                {index + 1}
              </span>
              <div className={index % 2 === 1 ? 'lg:order-2' : ''}>
                <h2 className="text-[1.75rem] leading-9 font-medium tracking-[-0.025em] text-balance md:text-4xl md:leading-[1.15]">{title}</h2>
                <p className="max-w-[46ch] pt-3 text-[17px] leading-7 text-pretty text-muted-foreground">{words}</p>
              </div>
              <div className="min-w-0 max-lg:-ml-20 max-lg:pt-1 max-lg:md:ml-0">{pictures[index]}</div>
            </li>
          ))}
        </ol>
      </Section>

      <Section>
        <div className="grid grid-cols-1 items-start gap-10 lg:grid-cols-[1fr_1.4fr] lg:gap-16">
          <div>
            <Heading lines={text.examples.title} className="pb-5 md:pb-5" />
            <p className="max-w-[38ch] pb-7 text-[17px] leading-7 text-pretty text-muted-foreground">{text.examples.text}</p>
            <PillLink href="/demo/dodaj">{site.cta.demo}</PillLink>
          </div>
          <div className="panel reveal">
            <table className="w-full text-left text-[17px]">
              <thead className="text-sm text-muted-foreground max-sm:sr-only">
                <tr>
                  <th className="px-6 pt-5 pb-3 font-medium md:px-8">{text.examples.write}</th>
                  <th className="px-6 pt-5 pb-3 font-medium md:px-8">{text.examples.get}</th>
                </tr>
              </thead>
              <tbody>
                {text.examples.rows.map(({ write, get }) => (
                  <tr key={write} className="border-t border-sage/12 max-sm:flex max-sm:flex-col max-sm:px-5 max-sm:py-4 max-sm:first:border-t-0">
                    <td className="font-medium sm:px-6 sm:py-5 md:px-8">„{write}”</td>
                    <td className="text-foreground/75 max-sm:pt-1.5 sm:px-6 sm:py-5 md:px-8">
                      <span className="flex items-start gap-2.5">
                        <ArrowRight className="mt-1 size-4 shrink-0 text-mint" aria-hidden />
                        {get}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </Section>

      <Section id="pitanja" className="scroll-mt-16">
        <div className="grid grid-cols-1 gap-2 lg:grid-cols-[1fr_1.8fr] lg:gap-16">
          <Heading lines={text.questions.title} className="lg:sticky lg:top-32 lg:self-start" />
          <div className="border-b border-sage/15">
            {text.questions.list.map(({ q, a }) => (
              <details key={q} className="group border-t border-sage/15">
                <summary className="flex min-h-16 cursor-pointer list-none items-center justify-between gap-5 py-4 text-lg leading-7 font-medium outline-none hover:text-mint focus-visible:ring-3 focus-visible:ring-ring [&::-webkit-details-marker]:hidden">
                  {q}
                  <Plus className="size-5 shrink-0 text-mint transition-transform group-open:rotate-45 motion-reduce:transition-none" aria-hidden />
                </summary>
                <p className="max-w-[62ch] pr-8 pb-7 text-[17px] leading-7 text-pretty text-foreground/75">{a}</p>
              </details>
            ))}
          </div>
        </div>
      </Section>
      <Closing />
    </>
  );
}
