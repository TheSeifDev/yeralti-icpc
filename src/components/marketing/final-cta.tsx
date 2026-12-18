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
        className="grid-lines-dark pointer-events-none absolute inset-0 opacity-25"
      />
      <div
        aria-hidden="true"
        className="cta-glow-wave pointer-events-none absolute inset-x-0 bottom-0 h-72"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2"
      >
        <span className="block size-[34rem] rounded-full border border-white/10 sm:size-[48rem]" />
        <span className="absolute top-1/2 left-1/2 block size-[24rem] -translate-x-1/2 -translate-y-1/2 rounded-full border border-white/10 sm:size-[34rem]" />
      </div>

      <Reveal className="relative mx-auto max-w-4xl">
        <h2
          id="final-cta-heading"
          className="text-4xl leading-[1.02] font-semibold tracking-[-0.04em] text-balance text-white sm:text-6xl lg:text-7xl"
        >
          {finalCta.title}{" "}
          <span className="text-accent-light italic">
            {finalCta.titleAccent}
          </span>
        </h2>
        <p className="mx-auto mt-6 max-w-2xl text-base leading-relaxed text-pretty text-white/85 sm:text-lg">
          {finalCta.subtitle}
        </p>
        <CtaButtons tone="final" className="mt-10" />
      </Reveal>
    </section>
  );
}
