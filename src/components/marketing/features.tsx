import { Check, Repeat2, ShieldCheck, Trophy } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { cn } from "cn";
import { content } from "./content";
import { MarketingIcon } from "./icon";
import { Reveal, RevealGroup } from "./reveal";
import { SectionLabel } from "./section-label";

const { features } = content;

function QueueVisual() {
  return (
    <div
      aria-hidden="true"
      className="relative w-full max-w-[230px] shrink-0 rounded-2xl border border-white/10 bg-white/6 p-4 backdrop-blur-md"
    >
      <div className="flex items-center justify-between text-white/45">
        <Repeat2 className="size-3.5 text-lavender" />
        <span className="font-mono text-[10px] tracking-[0.18em] uppercase">
          {features.queueVisual.slice(0, 3).join(" · ")}
        </span>
      </div>
      <div className="mt-3 space-y-2">
        {[0, 3].map((offset) => (
          <div key={offset} className="flex gap-2">
            {features.queueVisual.slice(offset, offset + 3).map((team, index) => (
              <span
                key={`${offset}-${team}-${index}`}
                className={cn(
                  "flex h-9 flex-1 items-center justify-center rounded-xl border font-mono text-xs font-medium",
                  offset === 0 && index === 1
                    ? "border-lavender/60 bg-lavender/20 text-white shadow-[0_0_24px_-6px_var(--lavender)]"
                    : "border-white/10 bg-navy/35 text-white/70",
                )}
              >
                {team}
              </span>
            ))}
          </div>
        ))}
      </div>
      <div className="mt-3 h-1 overflow-hidden rounded-full bg-white/10">
        <div className="h-full w-2/3 rounded-full bg-linear-to-r from-blue to-lavender" />
      </div>
    </div>
  );
}

function SandboxVisual() {
  return (
    <div
      aria-hidden="true"
      className="relative flex h-36 items-center justify-center overflow-hidden rounded-2xl border border-ink/8 bg-linear-to-br from-mist via-white to-lavender/25"
    >
      <span className="absolute size-28 rounded-full border border-indigo/12" />
      <span className="absolute size-20 rounded-full border border-indigo/18" />
      <span className="absolute size-12 rounded-full border border-indigo/25 bg-white/60 shadow-[0_0_35px_-10px_var(--indigo)]" />
      <ShieldCheck className="relative size-6 text-indigo" />
      <span className="absolute top-4 left-4 size-1.5 rounded-full bg-violet/50" />
      <span className="absolute right-5 bottom-5 size-1.5 rounded-full bg-blue/50" />
    </div>
  );
}

function StatusVisual() {
  return (
    <div
      aria-hidden="true"
      className="flex flex-col gap-1.5 rounded-2xl border border-ink/8 bg-white/60 p-3.5"
    >
      {features.statusFlow.map((step, index) => {
        const active = step === "running";
        const done = index < 2;
        return (
          <div
            key={step}
            className={cn(
              "flex items-center gap-2.5 rounded-xl px-3 py-2 text-xs font-medium transition-colors",
              active
                ? "bg-brand-gradient text-white shadow-[0_12px_30px_-14px_var(--indigo)]"
                : "text-body",
            )}
          >
            <span
              className={cn(
                "flex size-4 items-center justify-center rounded-full border",
                active
                  ? "border-white/40 bg-white/15"
                  : done
                    ? "border-indigo/25 bg-indigo/10 text-indigo"
                    : "border-ink/15",
              )}
            >
              {done && <Check className="size-2.5" />}
              {active && <span className="size-1.5 rounded-full bg-white" />}
            </span>
            <span>{step}</span>
            <span
              className={cn(
                "ml-auto font-mono text-[10px]",
                active ? "text-white/70" : "text-ink/30",
              )}
            >
              0{index + 1}
            </span>
          </div>
        );
      })}
    </div>
  );
}

function VerdictVisual() {
  return (
    <div
      aria-hidden="true"
      className="relative w-full max-w-[250px] shrink-0 rounded-2xl border border-white/15 bg-white/10 p-4 backdrop-blur-md"
    >
      <div className="flex items-center justify-between">
        <Trophy className="size-4 text-lavender" />
        <div className="flex items-end gap-1">
          {[10, 16, 12, 22, 18].map((height, index) => (
            <span
              key={height}
              style={{ height }}
              className={cn(
                "w-1.5 rounded-full",
                index === 3 ? "bg-white" : "bg-white/25",
              )}
            />
          ))}
        </div>
      </div>
      <div className="mt-4 grid grid-cols-3 gap-1.5">
        {features.verdicts.map((verdict) => (
          <span
            key={verdict}
            className={cn(
              "flex h-8 items-center justify-center rounded-lg border font-mono text-[11px] font-medium tracking-wider",
              verdict === "AC"
                ? "border-white bg-white text-ink"
                : "border-white/12 bg-white/6 text-white/65",
            )}
          >
            {verdict}
          </span>
        ))}
      </div>
    </div>
  );
}

export function Features() {
  return (
    <section
      id="features"
      aria-labelledby="features-heading"
      className="relative scroll-mt-24 py-24 sm:py-32"
    >
      <div className="mx-auto max-w-6xl px-4 sm:px-6">
        <div className="flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
          <Reveal className="max-w-2xl">
            <SectionLabel index={features.index}>{features.eyebrow}</SectionLabel>
            <h2
              id="features-heading"
              className="mt-5 text-4xl leading-[1.02] font-semibold tracking-[-0.04em] text-balance text-ink sm:text-5xl lg:text-6xl"
            >
              {features.title}{" "}
              <span className="text-accent-gradient italic">
                {features.titleAccent}
              </span>
            </h2>
          </Reveal>
          <Reveal delay={0.08} className="max-w-sm lg:pb-2">
            <p className="text-base leading-relaxed text-pretty text-body">
              {features.description}
            </p>
          </Reveal>
        </div>

        <RevealGroup
          className="mt-14 grid gap-4 md:grid-cols-2 lg:grid-cols-12 lg:auto-rows-fr"
          stagger={0.08}
          start="top 80%"
        >
          <Card
            data-reveal-item
            className="bento-aurora-dark relative gap-0 overflow-hidden rounded-[2rem] border border-white/10 bg-transparent py-0 text-white ring-0 shadow-[0_40px_100px_-50px_var(--indigo)] transition-all duration-300 hover:-translate-y-1 hover:border-white/20 hover:shadow-[0_46px_110px_-48px_var(--indigo)] md:col-span-2 lg:col-span-7"
          >
            <div
              aria-hidden="true"
              className="grain-overlay pointer-events-none absolute inset-0 opacity-15"
            />
            <CardHeader className="relative flex flex-col gap-6 p-6 pb-0 sm:flex-row sm:items-start sm:justify-between sm:p-8 sm:pb-0">
              <div className="flex flex-col gap-4">
                <span className="flex size-11 items-center justify-center rounded-2xl border border-white/15 bg-white/10 text-white">
                  <MarketingIcon name="scale" className="size-5" />
                </span>
                <CardTitle className="text-2xl font-semibold tracking-[-0.03em] text-white sm:text-3xl">
                  {features.items[0].title}
                </CardTitle>
              </div>
              <QueueVisual />
            </CardHeader>
            <CardContent className="relative mt-auto p-6 pt-4 sm:p-8 sm:pt-5">
              <p className="max-w-md text-sm leading-relaxed text-pretty text-white/70 sm:text-base">
                {features.items[0].description}
              </p>
            </CardContent>
          </Card>

          <Card
            id={features.items[1].anchor}
            data-reveal-item
            className="relative scroll-mt-28 gap-0 overflow-hidden rounded-[2rem] border border-white/70 bg-white/65 py-0 text-ink ring-0 shadow-[0_30px_80px_-55px_var(--indigo)] backdrop-blur-xl transition-all duration-300 hover:-translate-y-1 hover:border-white hover:bg-white/80 hover:shadow-[0_38px_90px_-50px_var(--indigo)] md:col-span-1 lg:col-span-5"
          >
            <CardHeader className="flex-col gap-4 p-6 pb-0 sm:p-8 sm:pb-0">
              <span className="flex size-11 items-center justify-center rounded-2xl border border-indigo/15 bg-indigo/8 text-indigo">
                <MarketingIcon name={features.items[1].icon} className="size-5" />
              </span>
              <CardTitle className="text-2xl font-semibold tracking-[-0.03em] text-ink">
                {features.items[1].title}
              </CardTitle>
            </CardHeader>
            <CardContent className="flex flex-1 flex-col gap-4 p-6 pt-4 sm:p-8 sm:pt-5">
              <p className="text-sm leading-relaxed text-pretty text-body sm:text-base">
                {features.items[1].description}
              </p>
              <div className="mt-auto">
                <SandboxVisual />
              </div>
            </CardContent>
          </Card>

          <Card
            data-reveal-item
            className="relative gap-0 overflow-hidden rounded-[2rem] border border-white/70 bg-white/65 py-0 text-ink ring-0 shadow-[0_30px_80px_-55px_var(--indigo)] backdrop-blur-xl transition-all duration-300 hover:-translate-y-1 hover:border-white hover:bg-white/80 hover:shadow-[0_38px_90px_-50px_var(--indigo)] md:col-span-1 lg:col-span-5"
          >
            <CardHeader className="flex-col gap-4 p-6 pb-0 sm:p-8 sm:pb-0">
              <span className="flex size-11 items-center justify-center rounded-2xl border border-indigo/15 bg-indigo/8 text-indigo">
                <MarketingIcon name={features.items[2].icon} className="size-5" />
              </span>
              <CardTitle className="text-2xl font-semibold tracking-[-0.03em] text-ink">
                {features.items[2].title}
              </CardTitle>
            </CardHeader>
            <CardContent className="flex flex-1 flex-col gap-4 p-6 pt-4 sm:p-8 sm:pt-5">
              <p className="text-sm leading-relaxed text-pretty text-body sm:text-base">
                {features.items[2].description}
              </p>
              <div className="mt-auto">
                <StatusVisual />
              </div>
            </CardContent>
          </Card>

          <Card
            data-reveal-item
            className="bento-aurora-violet relative gap-0 overflow-hidden rounded-[2rem] border border-white/15 bg-transparent py-0 text-white ring-0 shadow-[0_40px_100px_-50px_var(--violet)] transition-all duration-300 hover:-translate-y-1 hover:border-white/25 hover:shadow-[0_46px_110px_-46px_var(--violet)] md:col-span-2 lg:col-span-7"
          >
            <div
              aria-hidden="true"
              className="grain-overlay pointer-events-none absolute inset-0 opacity-15"
            />
            <CardHeader className="relative flex flex-col gap-6 p-6 pb-0 sm:flex-row sm:items-start sm:justify-between sm:p-8 sm:pb-0">
              <div className="flex flex-col gap-4">
                <span className="flex size-11 items-center justify-center rounded-2xl border border-white/20 bg-white/15 text-white">
                  <MarketingIcon name={features.items[3].icon} className="size-5" />
                </span>
                <CardTitle className="text-2xl font-semibold tracking-[-0.03em] text-white sm:text-3xl">
                  {features.items[3].title}
                </CardTitle>
              </div>
              <VerdictVisual />
            </CardHeader>
            <CardContent className="relative mt-auto p-6 pt-4 sm:p-8 sm:pt-5">
              <p className="max-w-md text-sm leading-relaxed text-pretty text-white/80 sm:text-base">
                {features.items[3].description}
              </p>
            </CardContent>
          </Card>
        </RevealGroup>
      </div>
    </section>
  );
}
