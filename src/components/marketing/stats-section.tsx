import { content } from "./content";
import { CountUp } from "./count-up";
import { MarketingIcon } from "./icon";
import { PillLink } from "./pill-link";
import { Reveal, RevealGroup } from "./reveal";
import { SectionLabel } from "./section-label";

const cellBorders = [
  "border-b border-ink/8 sm:border-r",
  "border-b border-ink/8",
  "border-b border-ink/8 sm:border-r sm:border-b-0",
  "",
];

export function PlatformStats() {
  const { platform } = content;

  return (
    <section
      aria-labelledby="platform-heading"
      className="relative overflow-hidden py-24 sm:py-32"
    >
      <div
        aria-hidden="true"
        className="grid-lines-light pointer-events-none absolute inset-0 opacity-70"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-32 right-[-12%] size-[34rem] rounded-full bg-linear-to-br from-blue/12 via-indigo/10 to-violet/12 blur-3xl"
      />
      <div className="relative mx-auto max-w-6xl px-4 sm:px-6">
        <div className="flex flex-col gap-8 lg:flex-row lg:items-end lg:justify-between">
          <Reveal className="max-w-2xl">
            <SectionLabel index={platform.index}>{platform.eyebrow}</SectionLabel>
            <h2
              id="platform-heading"
              className="mt-5 text-4xl leading-[1.02] font-semibold tracking-[-0.04em] text-balance text-ink sm:text-5xl lg:text-6xl"
            >
              {platform.title}{" "}
              <span className="text-accent-gradient italic">
                {platform.titleAccent}
              </span>
            </h2>
          </Reveal>
          <Reveal delay={0.08} className="lg:pb-1.5">
            <PillLink link={platform.cta} />
          </Reveal>
        </div>

        <RevealGroup
          className="relative mt-14 grid grid-cols-1 overflow-hidden rounded-[2rem] border border-white/70 bg-white/55 shadow-[0_40px_100px_-60px_var(--indigo)] backdrop-blur-xl sm:grid-cols-2 sm:auto-rows-fr"
          start="top 88%"
        >
          <div
            aria-hidden="true"
            className="pointer-events-none absolute top-1/2 left-1/2 hidden size-2.5 -translate-x-1/2 -translate-y-1/2 rounded-full bg-indigo shadow-[0_0_20px_5px_color-mix(in_srgb,var(--violet)_45%,transparent)] sm:block"
          />
          {platform.stats.map((stat, index) => (
            <div
              key={stat.caption}
              data-reveal-item
              className={`group relative flex flex-col gap-4 p-6 transition-colors duration-300 hover:bg-white/80 sm:p-8 ${cellBorders[index]}`}
            >
              <div className="flex items-center justify-between">
                <span className="flex size-11 items-center justify-center rounded-2xl border border-indigo/15 bg-indigo/8 text-indigo transition-colors duration-300 group-hover:border-indigo/25 group-hover:bg-indigo/12">
                  <MarketingIcon name={stat.icon} className="size-5" />
                </span>
                <span className="font-mono text-[11px] tracking-[0.18em] text-ink/30">
                  0{index + 1}
                </span>
              </div>
              <CountUp
                value={stat.value}
                className="mt-2 block text-6xl leading-none font-semibold tracking-[-0.05em] text-ink sm:text-7xl lg:text-8xl"
              />
              <p className="max-w-[16rem] text-sm leading-relaxed text-body">
                {stat.caption}
              </p>
            </div>
          ))}
        </RevealGroup>
      </div>
    </section>
  );
}
