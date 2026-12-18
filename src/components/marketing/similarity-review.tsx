import { ScanSearch } from "lucide-react";
import { cn } from "cn";
import { content } from "./content";
import { MarketingIcon } from "./icon";
import { Reveal } from "./reveal";
import { SectionLabel } from "./section-label";

export function SimilarityReview() {
  const { similarity } = content;
  const { mock } = similarity;

  return (
    <section
      id="similarity"
      aria-labelledby="similarity-heading"
      className="relative scroll-mt-24 px-4 py-10 sm:px-6 sm:py-14"
    >
      <div
        data-nav-dark
        className="panel-aurora relative mx-auto max-w-6xl overflow-hidden rounded-[2.5rem] border border-white/10 px-5 py-16 text-white shadow-[0_50px_120px_-60px_var(--indigo)] sm:px-10 sm:py-20 lg:px-14 lg:py-24"
      >
        <div
          aria-hidden="true"
          className="grid-lines-dark pointer-events-none absolute inset-0 opacity-45"
        />
        <div
          aria-hidden="true"
          className="grain-overlay pointer-events-none absolute inset-0 opacity-15"
        />

        <div className="relative grid items-center gap-12 lg:grid-cols-[0.92fr_1.08fr] lg:gap-16">
          <Reveal>
            <SectionLabel index={similarity.index} tone="dark">
              {similarity.eyebrow}
            </SectionLabel>
            <h2
              id="similarity-heading"
              className="mt-5 text-4xl leading-[1.02] font-semibold tracking-[-0.04em] text-balance text-white sm:text-5xl lg:text-6xl"
            >
              {similarity.title}{" "}
              <span className="text-accent-light italic">
                {similarity.titleAccent}
              </span>
            </h2>
            <p className="mt-5 max-w-lg text-base leading-relaxed text-pretty text-white/70">
              {similarity.description}
            </p>
            <ul className="mt-8 space-y-3">
              {similarity.points.map((point) => (
                <li
                  key={point.text}
                  className="flex gap-3 rounded-2xl border border-white/10 bg-white/[0.04] p-4 backdrop-blur-sm transition-colors duration-300 hover:border-white/15 hover:bg-white/[0.07]"
                >
                  <span className="flex size-9 shrink-0 items-center justify-center rounded-xl border border-white/10 bg-white/8 text-lavender">
                    <MarketingIcon name={point.icon} className="size-4" />
                  </span>
                  <p className="text-sm leading-relaxed text-white/80">
                    {point.text}
                  </p>
                </li>
              ))}
            </ul>
          </Reveal>

          <Reveal delay={0.1} className="relative">
            <div
              aria-hidden="true"
              className="absolute -inset-6 -z-10 rounded-[2.5rem] bg-linear-to-br from-blue/35 via-indigo/25 to-violet/35 blur-3xl"
            />
            <figure>
              <div className="overflow-hidden rounded-[1.75rem] border border-white/15 bg-navy/55 shadow-[0_40px_100px_-30px_rgb(0_0_0/0.7)] backdrop-blur-2xl">
                <div className="flex items-center justify-between gap-3 border-b border-white/10 px-4 py-3.5 sm:px-5">
                  <span className="inline-flex items-center gap-1.5 rounded-full border border-lavender/30 bg-lavender/12 px-2.5 py-1 text-xs font-medium text-lavender">
                    <span
                      aria-hidden="true"
                      className="size-1.5 rounded-full bg-lavender shadow-[0_0_10px_2px_color-mix(in_srgb,var(--lavender)_70%,transparent)]"
                    />
                    {mock.badge}
                  </span>
                  <span className="text-xs text-white/50">{mock.caption}</span>
                </div>

                <div
                  aria-hidden="true"
                  className="grid grid-cols-1 divide-y divide-white/10 sm:grid-cols-2 sm:divide-x sm:divide-y-0"
                >
                  {mock.paneLabels.map((label, column) => (
                    <div key={label} className="min-w-0">
                      <div className="border-b border-white/10 bg-white/[0.04] px-3 py-2.5 text-[11px] font-medium text-white/60 sm:px-4">
                        {label}
                      </div>
                      <div className="overflow-x-auto p-3 font-mono text-[11px] leading-5 sm:p-4">
                        <div className="min-w-max">
                          {mock.lines.map((line) => {
                            const code = column === 0 ? line.a : line.b;
                            return (
                              <div
                                key={line.n}
                                className={cn(
                                  "rounded-sm px-1.5",
                                  line.match
                                    ? "bg-lavender/12 text-white"
                                    : "text-white/45",
                                )}
                              >
                                <span className="mr-3 inline-block w-3 text-right text-white/25 select-none">
                                  {line.n}
                                </span>
                                <span>{code}</span>
                              </div>
                            );
                          })}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>

                <figcaption className="flex items-center gap-2 border-t border-white/10 px-4 py-3.5 text-xs text-white/55 sm:px-5">
                  <ScanSearch
                    className="size-3.5 shrink-0 text-lavender"
                    aria-hidden="true"
                  />
                  {mock.summary}
                </figcaption>
              </div>
            </figure>
          </Reveal>
        </div>
      </div>
    </section>
  );
}
