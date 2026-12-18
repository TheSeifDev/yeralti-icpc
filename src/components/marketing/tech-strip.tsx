import { content } from "./content";
import { MarketingIcon } from "./icon";
import { Reveal } from "./reveal";

export function TechStrip() {
  return (
    <Reveal className="bg-mist">
      <div className="mx-auto flex max-w-6xl flex-col items-center gap-4 px-4 py-8 sm:flex-row sm:justify-between sm:gap-8 sm:px-6">
        <span className="text-[11px] font-semibold tracking-[0.18em] text-ink/40 uppercase">
          {content.hero.techLabel}
        </span>
        <ul className="flex flex-wrap items-center justify-center gap-x-7 gap-y-3 text-ink/55 sm:justify-end">
          {content.hero.techMarks.map((mark) => (
            <li
              key={mark.label}
              className="flex items-center gap-2 text-sm font-medium"
            >
              <MarketingIcon name={mark.icon} className="size-4" />
              {mark.label}
            </li>
          ))}
        </ul>
      </div>
    </Reveal>
  );
}
