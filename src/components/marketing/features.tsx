import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { content } from "./content";
import { MarketingIcon } from "./icon";
import { Reveal, RevealGroup } from "./reveal";

export function Features() {
  const { features } = content;

  return (
    <section
      id="features"
      aria-labelledby="features-heading"
      className="relative scroll-mt-24 py-20 sm:py-28"
    >
      <div className="mx-auto max-w-6xl px-4 sm:px-6">
        <Reveal className="mx-auto max-w-2xl text-center">
          <p className="text-sm font-semibold tracking-wide text-indigo uppercase">
            {features.eyebrow}
          </p>
          <h2
            id="features-heading"
            className="mt-4 text-3xl leading-[1.05] font-semibold tracking-[-0.03em] text-balance text-ink sm:text-4xl lg:text-5xl"
          >
            {features.title}{" "}
            <span className="text-accent-gradient italic">
              {features.titleAccent}
            </span>
          </h2>
          <p className="mx-auto mt-4 max-w-xl text-base leading-relaxed text-pretty text-body">
            {features.description}
          </p>
        </Reveal>

        <RevealGroup
          className="mt-14 grid gap-4 sm:grid-cols-2 lg:grid-cols-4"
          stagger={0.08}
        >
          {features.items.map((item) => (
            <Card
              key={item.title}
              id={item.anchor}
              data-reveal-item
              className="scroll-mt-28 gap-4 rounded-3xl border border-white/70 bg-white/65 py-6 ring-0 shadow-[0_24px_60px_-40px_var(--indigo)] backdrop-blur-md transition-transform duration-300 hover:-translate-y-1"
            >
              <CardHeader className="gap-4">
                <span className="flex size-11 items-center justify-center rounded-full bg-indigo/10 text-indigo">
                  <MarketingIcon name={item.icon} className="size-5" />
                </span>
                <CardTitle className="text-lg font-semibold text-ink">
                  {item.title}
                </CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-sm leading-relaxed text-body">
                  {item.description}
                </p>
              </CardContent>
            </Card>
          ))}
        </RevealGroup>
      </div>
    </section>
  );
}
