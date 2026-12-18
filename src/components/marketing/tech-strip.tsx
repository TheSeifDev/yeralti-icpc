import { content } from "./content";
import { MarketingIcon } from "./icon";
import { Reveal } from "./reveal";

export function TechStrip() {
  return (
    <Reveal className="border-t border-ink/5 bg-mist">
      <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
        <ul className="flex flex-wrap items-center justify-center gap-x-8 gap-y-3 text-ink/60">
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
