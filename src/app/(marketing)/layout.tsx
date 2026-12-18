import type { ReactNode } from "react";
import { content } from "@/components/marketing/content";
import { SmoothScroll } from "@/components/marketing/smooth-scroll";

export default function MarketingLayout({ children }: { children: ReactNode }) {
  return (
    <SmoothScroll>
      <a
        href="#main"
        data-no-smooth
        className="sr-only focus:not-sr-only focus:fixed focus:top-4 focus:left-4 focus:z-60 focus:rounded-full focus:bg-white focus:px-4 focus:py-2 focus:text-sm focus:font-medium focus:text-ink focus:ring-2 focus:ring-indigo focus:outline-none"
      >
        {content.a11y.skipToContent}
      </a>
      {children}
    </SmoothScroll>
  );
}
