import { ArrowRight, Check, Repeat2 } from "lucide-react";
import { cn } from "cn";
import { content } from "./content";

const { console: copy } = content.hero;

export function JudgeConsole({ className }: { className?: string }) {
  return (
    <div className={cn("relative mx-auto w-full max-w-4xl", className)}>
      <div
        aria-hidden="true"
        className="absolute -inset-x-8 -inset-y-6 -z-10 rounded-[3rem] bg-linear-to-r from-blue/35 via-indigo/30 to-violet/35 blur-3xl sm:-inset-x-14"
      />
      <figure
        aria-label={`${copy.label} — ${copy.caption}`}
        className="overflow-hidden rounded-[1.75rem] border border-white/15 bg-navy/55 shadow-[0_40px_100px_-32px_rgb(7_11_42/0.9)] backdrop-blur-2xl"
      >
        <figcaption className="sr-only">
          {copy.label} ({copy.caption})
        </figcaption>

        <div
          aria-hidden="true"
          className="flex items-center justify-between gap-3 border-b border-white/10 px-4 py-3 sm:px-5"
        >
          <div className="flex items-center gap-2.5">
            <span className="flex items-center gap-1.5">
              <span className="size-2 rounded-full bg-white/20" />
              <span className="size-2 rounded-full bg-white/20" />
              <span className="size-2 rounded-full bg-white/20" />
            </span>
            <span className="ml-1 flex items-center gap-2 text-xs font-medium text-white/85">
              <span className="relative flex size-2">
                <span className="absolute inline-flex size-full animate-ping rounded-full bg-lavender opacity-60 motion-reduce:animate-none" />
                <span className="relative inline-flex size-2 rounded-full bg-lavender" />
              </span>
              {copy.label}
            </span>
          </div>
          <span className="rounded-full border border-white/10 bg-white/5 px-2.5 py-0.5 text-[10px] font-medium tracking-[0.12em] text-white/50 uppercase">
            {copy.caption}
          </span>
        </div>

        <div
          aria-hidden="true"
          className="grid grid-cols-1 divide-y divide-white/10 sm:grid-cols-[1.05fr_1.15fr_0.8fr] sm:divide-x sm:divide-y-0"
        >
          <div className="flex flex-col gap-3 p-4 sm:p-5">
            <span className="flex items-center gap-1.5 text-[10px] font-semibold tracking-[0.16em] text-white/45 uppercase">
              <Repeat2 className="size-3 text-lavender" />
              {copy.queueLabel}
            </span>
            <div className="flex flex-wrap gap-1.5">
              {copy.queueTeams.map((team, index) => (
                <span
                  key={`${team}-${index}`}
                  className={cn(
                    "flex size-8 items-center justify-center rounded-lg border font-mono text-xs font-medium",
                    index === 1
                      ? "border-lavender/60 bg-lavender/20 text-white shadow-[0_0_20px_-4px_var(--lavender)]"
                      : "border-white/10 bg-white/5 text-white/70",
                  )}
                >
                  {team}
                </span>
              ))}
            </div>
            <div className="mt-auto pt-1">
              <span className="block h-1 overflow-hidden rounded-full bg-white/10">
                <span className="block h-full w-2/3 rounded-full bg-linear-to-r from-blue to-lavender" />
              </span>
            </div>
          </div>

          <div className="flex flex-col gap-2.5 p-4 sm:p-5">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[10px] font-semibold tracking-[0.16em] text-white/45 uppercase">
                {copy.submissionLabel}
              </span>
              <span className="rounded-md border border-blue/40 bg-blue/20 px-1.5 py-0.5 font-mono text-[10px] font-medium text-white/85">
                {copy.language}
              </span>
            </div>
            <div className="space-y-1 overflow-hidden rounded-xl border border-white/10 bg-navy/60 p-3 font-mono text-[10.5px] leading-5 text-white/70 sm:text-[11px]">
              {copy.code.map((line, index) => (
                <div key={line} className="flex gap-2.5 whitespace-pre">
                  <span className="w-3 shrink-0 text-right text-white/25 select-none">
                    {index + 1}
                  </span>
                  <span className={index === 2 ? "text-lavender" : undefined}>
                    {line}
                  </span>
                </div>
              ))}
            </div>
          </div>

          <div className="flex items-center gap-4 p-4 sm:flex-col sm:justify-center sm:gap-3 sm:p-5 sm:text-center">
            <div className="relative flex size-16 shrink-0 items-center justify-center rounded-full bg-linear-to-br from-blue/30 via-indigo/25 to-violet/30 ring-1 ring-lavender/50 shadow-[0_0_44px_-10px_var(--lavender)]">
              <span className="text-xl font-semibold tracking-tight text-white">
                {copy.verdict}
              </span>
            </div>
            <div className="flex flex-col gap-0.5">
              <span className="text-[10px] font-semibold tracking-[0.16em] text-white/45 uppercase">
                {copy.verdictLabel}
              </span>
              <span className="text-xs leading-snug text-white/75">
                {copy.verdictNote}
              </span>
            </div>
          </div>
        </div>

        <div
          aria-hidden="true"
          className="flex items-center gap-2 border-t border-white/10 bg-white/[0.03] px-4 py-3 sm:gap-3 sm:px-5"
        >
          {copy.flow.map((step, index) => {
            const isCurrent = step === "running";
            const isDone = index < 2;
            return (
              <div key={step} className="flex flex-1 items-center gap-2">
                <span
                  className={cn(
                    "flex items-center gap-1 rounded-full border px-1.5 py-1 text-[9px] font-medium tracking-[0.04em] uppercase transition-colors sm:gap-1.5 sm:px-2.5 sm:text-[10px] sm:tracking-[0.08em]",
                    isCurrent
                      ? "border-lavender/50 bg-lavender/15 text-white"
                      : isDone
                        ? "border-white/15 bg-white/8 text-white/70"
                        : "border-white/8 text-white/35",
                  )}
                >
                  {isDone ? (
                    <Check className="size-2.5 text-lavender" />
                  ) : (
                    <span
                      className={cn(
                        "size-1.5 rounded-full",
                        isCurrent ? "bg-lavender" : "bg-white/25",
                      )}
                    />
                  )}
                  {step}
                </span>
                {index < copy.flow.length - 1 && (
                  <span className="flex flex-1 items-center">
                    <span className="h-px flex-1 bg-white/10" />
                    <ArrowRight className="size-2.5 shrink-0 text-white/25" />
                  </span>
                )}
              </div>
            );
          })}
        </div>
      </figure>
    </div>
  );
}
