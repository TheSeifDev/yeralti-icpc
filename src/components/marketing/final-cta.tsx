import { content } from "./content";
import { CtaButtons } from "./cta-buttons";
import { Reveal } from "./reveal";

export function FinalCta() {
  const { finalCta } = content;

  return (
    <section
      aria-labelledby="final-cta-heading"
      className="relative overflow-hidden px-4 pt-28 pb-24 text-center sm:px-6 sm:pt-36 sm:pb-28"
    >
      <div
        aria-hidden="true"
        className="cta-glow-wave pointer-events-none absolute inset-x-0 bottom-0 h-72"
      />
      <Reveal className="relative mx-auto max-w-3xl">
        <h2
          id="final-cta-heading"
          className="text-3xl leading-[1.05] font-semibold tracking-[-0.03em] text-balance text-white sm:text-4xl lg:text-6xl"
        >
          {finalCta.title}{" "}
          <span className="text-accent-light italic">
            {finalCta.titleAccent}
          </span>
        </h2>
        <p className="mx-auto mt-5 max-w-xl text-base leading-relaxed text-pretty text-white/90 sm:text-lg">
          {finalCta.subtitle}
        </p>
        <CtaButtons className="mt-9" />
      </Reveal>
    </section>
  );
}
