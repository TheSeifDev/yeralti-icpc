import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import { content } from "./content";
import { PillLink } from "./pill-link";
import { Reveal } from "./reveal";
import { SectionLabel } from "./section-label";

export function Faq() {
  const { faq } = content;

  return (
    <section
      id="faq"
      aria-labelledby="faq-heading"
      className="relative scroll-mt-24 overflow-hidden py-24 sm:py-32"
    >
      <div
        aria-hidden="true"
        className="pointer-events-none absolute right-[-14%] bottom-0 size-[30rem] rounded-full bg-linear-to-br from-violet/10 via-indigo/8 to-transparent blur-3xl"
      />
      <div className="relative mx-auto grid max-w-6xl gap-10 px-4 sm:px-6 lg:grid-cols-[0.85fr_1.15fr] lg:gap-16">
        <Reveal className="lg:sticky lg:top-28 lg:self-start">
          <SectionLabel index={faq.index}>{faq.eyebrow}</SectionLabel>
          <h2
            id="faq-heading"
            className="mt-5 text-4xl leading-[1.02] font-semibold tracking-[-0.04em] text-balance text-ink sm:text-5xl lg:text-6xl"
          >
            {faq.title}{" "}
            <span className="text-accent-gradient italic">
              {faq.titleAccent}
            </span>
          </h2>
          <p className="mt-4 max-w-sm text-base leading-relaxed text-body">
            {faq.helper}
          </p>
          <PillLink link={faq.cta} className="mt-8" />
        </Reveal>

        <Reveal delay={0.1}>
          <Accordion
            multiple
            defaultValue={[faq.items[0].question]}
            className="flex w-full flex-col gap-3"
          >
            {faq.items.map((item, index) => (
              <AccordionItem
                key={item.question}
                value={item.question}
                className="rounded-[1.5rem] border border-white/70 bg-white/60 px-5 backdrop-blur-xl transition-colors duration-300 not-last:border-b not-last:border-white/70 data-open:border-indigo/20 data-open:bg-white/85 data-open:shadow-[0_28px_70px_-55px_var(--indigo)] sm:px-6"
              >
                <AccordionTrigger className="gap-4 py-5 text-base font-medium tracking-[-0.01em] text-ink hover:no-underline sm:text-[17px] **:data-[slot=accordion-trigger-icon]:text-indigo">
                  <span className="flex items-start gap-3 text-left">
                    <span
                      aria-hidden="true"
                      className="pt-1 font-mono text-[11px] font-normal tracking-widest text-indigo/50"
                    >
                      0{index + 1}
                    </span>
                    <span>{item.question}</span>
                  </span>
                </AccordionTrigger>
                <AccordionContent className="pb-5 pl-8 text-sm leading-relaxed text-pretty text-body sm:pr-8 sm:text-[15px]">
                  {item.answer}
                </AccordionContent>
              </AccordionItem>
            ))}
          </Accordion>
        </Reveal>
      </div>
    </section>
  );
}
