import { Check, FilePenLine, Scale } from 'lucide-react';
import { Fragment } from 'react';
import { Section } from '@/components/public/section';
import { legal } from '@/text/bs';

interface LegalText {
  title: string;
  short: string[];
  sections: { id: string; title: string; text?: string[]; list?: string[] }[];
  lawyer: string[];
}

/** Text where [[...]] is a gap that still has to be filled in. */
function WithGaps({ children }: { children: string }) {
  return children.split(/(\[\[.+?\]\])/).map((part, index) =>
    part.startsWith('[[') ? (
      <mark key={index} className="rounded-md bg-[#3a3318] box-decoration-clone px-1.5 py-0.5 text-[#f0e2b0]">
        [{part.slice(2, -2)}]
      </mark>
    ) : (
      <Fragment key={index}>{part}</Fragment>
    ),
  );
}

/** Privatnost and Uslovi: a short version first, then every section, then what a lawyer must check. */
export function LegalPage({ content }: { content: LegalText }) {
  return (
    <Section lit className="pt-14 md:pt-24">
      <div className="flex flex-wrap items-center gap-x-5 gap-y-4">
        <h1 className="text-[2.75rem] leading-[1.04] font-medium tracking-[-0.035em] sm:text-6xl lg:text-7xl">{content.title}</h1>
        <span className="flex h-9 items-center gap-2 rounded-full border border-[#8a7a48] bg-[#2a2616] px-4 text-[15px] font-medium text-[#f0e2b0]">
          <FilePenLine className="size-4" aria-hidden /> {legal.draft}
        </span>
      </div>
      <p className="max-w-[60ch] pt-6 text-[17px] leading-7 text-pretty text-foreground/80">{legal.draftText}</p>
      <p className="pt-2 text-[15px] text-muted-foreground">{legal.date}</p>

      <ul className="panel mt-10 grid grid-cols-1 gap-x-10 gap-y-5 p-6 md:grid-cols-2 md:p-9">
        {content.short.map((point) => (
          <li key={point} className="flex gap-3.5 text-[17px] leading-7">
            <span className="mt-1 grid size-6 shrink-0 place-items-center rounded-full bg-mint/15 text-mint">
              <Check className="size-4" strokeWidth={3} aria-hidden />
            </span>
            {point}
          </li>
        ))}
      </ul>

      <div className="grid grid-cols-1 gap-12 pt-14 md:pt-20 lg:grid-cols-[17rem_1fr] lg:gap-20">
        <nav aria-label={legal.contents} className="lg:sticky lg:top-28 lg:self-start">
          <h2 className="pb-2 text-sm font-medium text-muted-foreground">{legal.contents}</h2>
          <ul className="max-lg:columns-2">
            {[...content.sections, { id: 'pravnik', title: legal.lawyerTitle }].map(({ id, title }) => (
              <li key={id}>
                <a href={`#${id}`} className="flex min-h-control items-center rounded-lg text-[15px] text-foreground/80 outline-none hover:text-mint focus-visible:ring-3 focus-visible:ring-ring lg:min-h-9">
                  {title}
                </a>
              </li>
            ))}
          </ul>
        </nav>
        <div className="flex max-w-[68ch] flex-col gap-12">
          {content.sections.map(({ id, title, text = [], list = [] }) => (
            <section key={id} id={id} className="scroll-mt-28">
              <h2 className="pb-3 text-2xl leading-8 font-medium tracking-[-0.02em]">{title}</h2>
              <div className="flex flex-col gap-4 text-[17px] leading-[1.7] text-foreground/80">
                {text.map((paragraph) => (
                  <p key={paragraph}>
                    <WithGaps>{paragraph}</WithGaps>
                  </p>
                ))}
                {list.length > 0 && (
                  <ul className="flex flex-col gap-3">
                    {list.map((item) => (
                      <li key={item} className="relative pl-6 before:absolute before:top-[0.7em] before:left-1 before:size-1.5 before:rounded-full before:bg-mint">
                        <WithGaps>{item}</WithGaps>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            </section>
          ))}
          <section id="pravnik" className="scroll-mt-28 rounded-[1.75rem] border border-dashed border-[#8a7a48] bg-[#2a2616]/45 p-6 md:p-9">
            <h2 className="flex items-center gap-3 pb-5 text-2xl leading-8 font-medium tracking-[-0.02em]">
              <Scale className="size-6 shrink-0 text-[#e6d9ac]" aria-hidden /> {legal.lawyerTitle}
            </h2>
            <ol className="flex list-decimal flex-col gap-3 pl-6 text-[17px] leading-[1.7] text-foreground/80 marker:text-[#e6d9ac]">
              {content.lawyer.map((item) => (
                <li key={item} className="pl-1.5">
                  {item}
                </li>
              ))}
            </ol>
          </section>
        </div>
      </div>
    </Section>
  );
}
