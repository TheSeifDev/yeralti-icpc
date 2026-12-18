import { ScanSearch } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { cn } from "cn";
import { content } from "./content";
import { MarketingIcon } from "./icon";
import { Reveal } from "./reveal";

export function SimilarityReview() {
  const { similarity } = content;
  const { mock } = similarity;

  return (
    <section
      id="similarity"
      aria-labelledby="similarity-heading"
      className="relative scroll-mt-24 py-20 sm:py-28"
    >
      <div className="mx-auto grid max-w-6xl items-center gap-12 px-4 sm:px-6 lg:grid-cols-2 lg:gap-16">
        <Reveal>
          <p className="text-sm font-semibold tracking-wide text-indigo uppercase">
            {similarity.eyebrow}
          </p>
          <h2
            id="similarity-heading"
            className="mt-4 text-3xl leading-[1.05] font-semibold tracking-[-0.03em] text-balance text-ink sm:text-4xl lg:text-5xl"
          >
            {similarity.title}{" "}
            <span className="text-accent-gradient italic">
              {similarity.titleAccent}
            </span>
          </h2>
          <p className="mt-4 max-w-xl text-base leading-relaxed text-pretty text-body">
            {similarity.description}
          </p>
          <ul className="mt-8 space-y-4">
            {similarity.points.map((point) => (
              <li key={point.text} className="flex gap-3">
                <span className="mt-0.5 flex size-8 shrink-0 items-center justify-center rounded-full bg-indigo/10 text-indigo">
                  <MarketingIcon name={point.icon} className="size-4" />
                </span>
                <p className="text-sm leading-relaxed text-body">
                  {point.text}
                </p>
              </li>
            ))}
          </ul>
        </Reveal>

        <Reveal delay={0.1} className="relative">
          <div
            aria-hidden="true"
            className="absolute -inset-4 -z-10 rounded-[2rem] bg-linear-to-br from-blue/20 via-indigo/10 to-violet/20 blur-2xl"
          />
          <figure>
            <div className="overflow-hidden rounded-3xl border border-white/70 bg-white/80 shadow-[0_30px_80px_-40px_var(--indigo)] backdrop-blur-md">
              <div className="flex items-center justify-between gap-3 border-b border-ink/10 px-4 py-3 sm:px-5">
                <Badge
                  variant="outline"
                  className="h-6 gap-1.5 border-indigo/25 bg-indigo/10 px-2.5 text-xs font-medium text-indigo"
                >
                  <span
                    aria-hidden="true"
                    className="size-1.5 rounded-full bg-indigo"
                  />
                  {mock.badge}
                </Badge>
                <span className="text-xs text-body">{mock.caption}</span>
              </div>

              <div
                aria-hidden="true"
                className="grid grid-cols-1 divide-y divide-ink/10 sm:grid-cols-2 sm:divide-x sm:divide-y-0"
              >
                {mock.paneLabels.map((label, column) => (
                  <div key={label} className="min-w-0">
                    <div className="border-b border-ink/10 bg-mist/60 px-3 py-2 text-[11px] font-medium text-body sm:px-4">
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
                                  ? "bg-indigo/10 text-ink"
                                  : "text-body",
                              )}
                            >
                              <span className="mr-3 inline-block w-3 text-right text-ink/35 select-none">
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

              <figcaption className="flex items-center gap-2 border-t border-ink/10 px-4 py-3 text-xs text-body sm:px-5">
                <ScanSearch
                  className="size-3.5 shrink-0 text-indigo"
                  aria-hidden="true"
                />
                {mock.summary}
              </figcaption>
            </div>
          </figure>
        </Reveal>
      </div>
    </section>
  );
}
