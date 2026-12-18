import { Check } from "lucide-react";
import { cn } from "cn";
import { content } from "./content";
import { MarketingIcon } from "./icon";
import { Reveal, RevealGroup } from "./reveal";
import { SectionLabel } from "./section-label";

const { builtFor } = content;

const glowTones = [
  "from-blue/25 via-indigo/10",
  "from-violet/25 via-indigo/10",
  "from-indigo/25 via-blue/10",
  "from-lavender/50 via-violet/10",
];

export function BuiltFor() {
  return (
    <section
      aria-labelledby="built-for-heading"
      className="relative overflow-hidden py-24 sm:py-32"
    >
      <div
        aria-hidden="true"
        className="pointer-events-none absolute top-24 left-[-10%] size-[28rem] rounded-full bg-linear-to-br from-blue/8 via-violet/8 to-transparent blur-3xl"
      />
      <div className="relative mx-auto max-w-6xl px-4 sm:px-6">
        <div className="flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
          <Reveal className="max-w-2xl">
            <SectionLabel index={builtFor.index}>{builtFor.eyebrow}</SectionLabel>
            <h2
              id="built-for-heading"
              className="mt-5 text-4xl leading-[1.02] font-semibold tracking-[-0.04em] text-balance text-ink sm:text-5xl lg:text-6xl"
            >
              {builtFor.title}{" "}
              <span className="text-accent-gradient italic">
                {builtFor.titleAccent}
              </span>
            </h2>
          </Reveal>
          <Reveal delay={0.08} className="max-w-sm lg:pb-2">
            <p className="text-base leading-relaxed text-pretty text-body">
              {builtFor.description}
            </p>
          </Reveal>
        </div>

        <RevealGroup
          className="mt-14 grid items-start gap-5 md:grid-cols-2 md:pb-14"
          stagger={0.09}
          start="top 80%"
        >
          {builtFor.audiences.map((audience, index) => (
            <article
              key={audience.audience}
              data-reveal-item
              className={cn(
                "group relative overflow-hidden rounded-[2rem] border border-white/70 bg-white/60 p-7 shadow-[0_35px_90px_-60px_var(--indigo)] backdrop-blur-xl transition-all duration-300 hover:-translate-y-1.5 hover:border-white hover:bg-white/80 sm:p-8",
                index % 2 === 1 && "md:mt-14",
              )}
            >
              <div
                aria-hidden="true"
                className={cn(
                  "pointer-events-none absolute -top-24 -right-24 size-56 rounded-full bg-linear-to-br to-transparent opacity-70 blur-2xl transition-opacity duration-300 group-hover:opacity-100",
                  glowTones[index],
                )}
              />

              <div className="relative flex items-center justify-between gap-4">
                <span className="flex size-12 items-center justify-center rounded-2xl border border-white/80 bg-white text-indigo shadow-[0_14px_35px_-18px_var(--indigo)]">
                  <MarketingIcon name={audience.icon} className="size-5" />
                </span>
                <span className="font-mono text-[11px] tracking-[0.2em] text-ink/30">
                  0{index + 1}
                </span>
              </div>

              <div className="relative">
                <p className="mt-6 flex items-center gap-2 text-[11px] font-semibold tracking-[0.18em] text-indigo uppercase">
                  <span
                    aria-hidden="true"
                    className="h-px w-4 bg-indigo/40"
                  />
                  {audience.audience}
                </p>
                <p className="mt-4 max-w-md text-2xl leading-[1.15] font-semibold tracking-[-0.03em] text-balance text-ink sm:text-[1.7rem]">
                  {audience.pain}
                </p>

                <div
                  aria-hidden="true"
                  className="my-6 h-px w-full bg-linear-to-r from-indigo/20 via-violet/12 to-transparent"
                />

                <div className="flex items-start gap-3">
                  <span className="mt-0.5 flex size-6 shrink-0 items-center justify-center rounded-full border border-indigo/15 bg-indigo/8 text-indigo">
                    <Check className="size-3" aria-hidden="true" />
                  </span>
                  <p className="max-w-sm text-sm leading-relaxed text-pretty text-body sm:text-[15px]">
                    {audience.answer}
                  </p>
                </div>
              </div>

            </article>
          ))}
        </RevealGroup>
      </div>
    </section>
  );
}
