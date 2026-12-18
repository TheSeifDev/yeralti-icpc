import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import { content } from "./content";
import { PillLink } from "./pill-link";
import { Reveal } from "./reveal";

export function Faq() {
  const { faq } = content;

  return (
    <section
      id="faq"
      aria-labelledby="faq-heading"
      className="relative scroll-mt-24 py-20 sm:py-28"
    >
      <div className="mx-auto grid max-w-6xl gap-10 px-4 sm:px-6 lg:grid-cols-[minmax(0,0.9fr)_minmax(0,1.4fr)] lg:gap-16">
        <Reveal>
          <h2
            id="faq-heading"
            className="text-3xl leading-[1.05] font-semibold tracking-[-0.03em] text-balance text-ink sm:text-4xl lg:text-5xl"
          >
            {faq.title}{" "}
            <span className="text-accent-gradient italic">
              {faq.titleAccent}
            </span>
          </h2>
          <p className="mt-4 text-base leading-relaxed text-body">
            {faq.helper}
          </p>
          <PillLink link={faq.cta} className="mt-6" />
        </Reveal>

        <Reveal delay={0.1}>
          <Accordion
            multiple
            defaultValue={[faq.items[0].question]}
            className="rounded-3xl border border-white/70 bg-white/70 px-5 backdrop-blur-md sm:px-7"
          >
            {faq.items.map((item) => (
              <AccordionItem
                key={item.question}
                value={item.question}
                className="border-ink/10"
              >
                <AccordionTrigger className="py-5 text-base font-medium text-ink hover:no-underline">
                  {item.question}
                </AccordionTrigger>
                <AccordionContent className="pb-5 text-sm leading-relaxed text-body">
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
