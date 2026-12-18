import { Separator } from "@/components/ui/separator";
import { cn } from "cn";
import { content } from "./content";
import { MarketingIcon } from "./icon";
import { Reveal, RevealGroup } from "./reveal";

export function BuiltFor() {
  const { builtFor } = content;

  return (
    <section
      aria-labelledby="built-for-heading"
      className="relative py-20 sm:py-28"
    >
      <div className="mx-auto max-w-6xl px-4 sm:px-6">
        <Reveal className="mx-auto max-w-2xl text-center">
          <p className="text-sm font-semibold tracking-wide text-indigo uppercase">
            {builtFor.eyebrow}
          </p>
          <h2
            id="built-for-heading"
            className="mt-4 text-3xl leading-[1.05] font-semibold tracking-[-0.03em] text-balance text-ink sm:text-4xl lg:text-5xl"
          >
            {builtFor.title}{" "}
            <span className="text-accent-gradient italic">
              {builtFor.titleAccent}
            </span>
          </h2>
          <p className="mx-auto mt-4 max-w-xl text-base leading-relaxed text-pretty text-body">
            {builtFor.description}
          </p>
        </Reveal>

        <RevealGroup
          className="mt-14 grid items-start gap-5 sm:grid-cols-2 sm:pb-10"
          stagger={0.1}
        >
          {builtFor.audiences.map((item, index) => (
            <article
              key={item.audience}
              data-reveal-item
              className={cn(
                "rounded-3xl border border-white/70 bg-linear-to-br from-white/85 via-white/65 to-white/35 p-6 shadow-[0_24px_60px_-40px_var(--indigo)] backdrop-blur-md sm:p-8",
                index % 2 === 1 && "sm:mt-10",
              )}
            >
              <div className="flex items-center gap-3">
                <span className="flex size-10 items-center justify-center rounded-full bg-indigo/10 text-indigo">
                  <MarketingIcon name={item.icon} className="size-5" />
                </span>
                <span className="text-xs font-semibold tracking-wider text-indigo uppercase">
                  {item.audience}
                </span>
              </div>
              <p className="mt-5 text-xl leading-snug font-medium text-balance text-ink">
                {item.pain}
              </p>
              <Separator className="my-5 bg-ink/10" />
              <p className="text-sm leading-relaxed text-body">
                {item.answer}
              </p>
            </article>
          ))}
        </RevealGroup>
      </div>
    </section>
  );
}
