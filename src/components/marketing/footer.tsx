import { ArrowUp, Gavel } from "lucide-react";
import { content } from "./content";

const { brand, footer } = content;

export function Footer() {
  return (
    <footer
      id="footer"
      className="relative z-10 overflow-hidden border-t border-white/15"
    >
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 -bottom-2 text-center text-[13vw] leading-none font-semibold tracking-[-0.06em] whitespace-nowrap text-white/[0.07] select-none sm:-bottom-4"
      >
        {brand.name}
      </div>

      <div className="relative z-10 mx-auto max-w-6xl px-4 py-14 sm:px-6 sm:py-16">
        <div className="grid grid-cols-2 gap-10 sm:grid-cols-3 lg:grid-cols-[1.6fr_repeat(3,minmax(0,1fr))]">
          <div className="col-span-2 sm:col-span-3 lg:col-span-1">
            <a
              href="#top"
              className="group inline-flex items-center gap-3 rounded-full outline-none focus-visible:ring-2 focus-visible:ring-white/70"
            >
              <span className="flex size-10 items-center justify-center rounded-xl bg-brand-gradient text-white ring-1 ring-white/25 transition-transform duration-300 group-hover:scale-105">
                <Gavel className="size-5" aria-hidden="true" />
              </span>
              <span className="flex items-center gap-2">
                <span className="text-base font-semibold tracking-[-0.01em] text-white">
                  {brand.name}
                </span>
                <span className="rounded-full border border-white/15 bg-white/10 px-2 py-0.5 text-[10px] font-semibold tracking-[0.14em] text-white/70 uppercase">
                  {brand.badge}
                </span>
              </span>
            </a>
            <p className="mt-4 max-w-xs text-sm leading-relaxed text-white/70">
              {brand.tagline}
            </p>
          </div>

          {footer.columns.map((column) => (
            <div key={column.title}>
              <h3 className="text-[11px] font-semibold tracking-[0.18em] text-white/50 uppercase">
                {column.title}
              </h3>
              <ul className="mt-4 space-y-2.5">
                {column.links.map((link) => (
                  <li key={link.label}>
                    <a
                      href={link.href}
                      className="inline-block rounded-sm text-sm text-white/75 transition-colors hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/70"
                    >
                      {link.label}
                    </a>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>

        <div className="mt-12 flex flex-col gap-4 border-t border-white/15 pt-6 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-xs text-white/55">{footer.copyright}</p>
          <a
            href="#top"
            className="inline-flex w-fit items-center gap-1.5 rounded-full border border-white/15 bg-white/5 px-3 py-1.5 text-xs font-medium text-white/75 backdrop-blur-sm transition-colors hover:bg-white/10 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/70"
          >
            <ArrowUp className="size-3.5" aria-hidden="true" />
            {footer.backToTop}
          </a>
        </div>
      </div>
    </footer>
  );
}
