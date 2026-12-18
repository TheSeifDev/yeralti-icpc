"use client";

import { useRef } from "react";
import { useGSAP } from "@gsap/react";
import gsap from "gsap";
import { ArrowRight } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { AuroraBackground } from "./aurora-background";
import { content } from "./content";
import { CtaButtons } from "./cta-buttons";
import { FloatingTags } from "./floating-tags";

export function Hero() {
  const ref = useRef<HTMLElement>(null);
  const { hero } = content;

  useGSAP(
    () => {
      if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
      const tl = gsap.timeline({ defaults: { ease: "power3.out" } });
      tl.from(".hero-badge", { y: 16, opacity: 0, duration: 0.5 })
        .from(
          ".hero-title-line",
          { y: 24, opacity: 0, duration: 0.6, stagger: 0.12 },
          "-=0.25",
        )
        .from(".hero-subtitle", { y: 16, opacity: 0, duration: 0.5 }, "-=0.3")
        .from(
          ".hero-cta > *",
          { y: 16, opacity: 0, duration: 0.5, stagger: 0.08 },
          "-=0.25",
        );
    },
    { scope: ref },
  );

  return (
    <section ref={ref} id="top" className="relative isolate overflow-hidden">
      <AuroraBackground />
      <FloatingTags />
      <div className="relative z-10 mx-auto flex min-h-[100svh] w-full max-w-6xl flex-col px-4 pt-28 sm:px-6 sm:pt-32">
        <div className="flex flex-1 flex-col items-center justify-center py-16 text-center">
          <a
            href={hero.badge.href}
            className="hero-badge inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/10 py-1.5 pr-4 pl-1.5 text-sm text-white/90 backdrop-blur-md transition-colors hover:bg-white/15 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white focus-visible:ring-offset-2 focus-visible:ring-offset-navy"
          >
            <Badge className="bg-white text-ink">{hero.badge.tag}</Badge>
            <span>{hero.badge.label}</span>
            <ArrowRight className="size-4" aria-hidden="true" />
          </a>

          <h1 className="mt-8 text-[1.85rem] leading-[1.05] font-semibold tracking-[-0.03em] text-balance text-white min-[420px]:text-[2.25rem] sm:text-5xl md:text-6xl lg:text-7xl xl:text-[5.25rem]">
            <span className="hero-title-line block">{hero.title}</span>
            <span className="hero-title-line text-accent-gradient block italic">
              {hero.titleAccent}
            </span>
          </h1>

          <p className="hero-subtitle mt-6 max-w-[42rem] text-base leading-relaxed text-pretty text-white/90 sm:text-lg">
            {hero.subtitle}
          </p>

          <CtaButtons className="hero-cta mt-9" />
        </div>
      </div>
    </section>
  );
}
