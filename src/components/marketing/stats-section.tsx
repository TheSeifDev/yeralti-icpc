import { content } from "./content";
import { CountUp } from "./count-up";
import { MarketingIcon } from "./icon";
import { PillLink } from "./pill-link";
import { Reveal, RevealGroup } from "./reveal";

export function PlatformStats() {
  const { platform } = content;

  return (
    <section
      aria-labelledby="platform-heading"
      className="relative py-20 sm:py-28"
    >
      <div className="mx-auto grid max-w-6xl items-center gap-12 px-4 sm:px-6 lg:grid-cols-2 lg:gap-16">
        <Reveal>
          <p className="text-sm font-semibold tracking-wide text-indigo uppercase">
            {platform.eyebrow}
          </p>
          <h2
            id="platform-heading"
            className="mt-4 text-3xl leading-[1.05] font-semibold tracking-[-0.03em] text-balance text-ink sm:text-4xl lg:text-5xl"
          >
            {platform.title}{" "}
            <span className="text-accent-gradient italic">
              {platform.titleAccent}
            </span>
          </h2>
          <PillLink link={platform.cta} className="mt-8" />
        </Reveal>

        <RevealGroup className="relative grid grid-cols-2" start="top 88%">
          <div
            aria-hidden="true"
            className="absolute top-0 left-1/2 h-full w-px -translate-x-1/2 bg-ink/10"
          />
          <div
            aria-hidden="true"
            className="absolute top-1/2 left-0 h-px w-full -translate-y-1/2 bg-ink/10"
          />
          <div
            aria-hidden="true"
            className="absolute top-1/2 left-1/2 size-2.5 -translate-x-1/2 -translate-y-1/2 rounded-full bg-indigo shadow-[0_0_18px_4px_color-mix(in_srgb,var(--violet)_45%,transparent)]"
          />
          {platform.stats.map((stat) => (
            <div
              key={stat.caption}
              data-reveal-item
              className="relative flex flex-col gap-3 p-4 sm:p-8"
            >
              <span className="flex size-10 items-center justify-center rounded-full bg-indigo/10 text-indigo">
                <MarketingIcon name={stat.icon} className="size-5" />
              </span>
              <CountUp
                value={stat.value}
                className="text-4xl font-semibold tracking-tight text-ink sm:text-5xl"
              />
              <p className="max-w-[15rem] text-sm leading-snug text-body">
                {stat.caption}
              </p>
            </div>
          ))}
        </RevealGroup>
      </div>
    </section>
  );
}
