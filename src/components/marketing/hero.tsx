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
import { JudgeConsole } from "./judge-console";

export function Hero() {
  const ref = useRef<HTMLElement>(null);
  const { hero } = content;

  useGSAP(
    () => {
      if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

      gsap.set(".hero-badge", { y: 16, opacity: 0 });
      gsap.set(".hero-title-line", { y: 28, opacity: 0 });
      gsap.set(".hero-subtitle", { y: 16, opacity: 0 });
      gsap.set(".hero-cta > *", { y: 16, opacity: 0 });
      gsap.set(".hero-console", { y: 36, opacity: 0 });

      gsap
        .timeline({ defaults: { ease: "power3.out" } })
        .to(".hero-badge", {
          y: 0,
          opacity: 1,
          duration: 0.5,
          clearProps: "opacity,transform",
        })
        .to(
          ".hero-title-line",
          {
            y: 0,
            opacity: 1,
            duration: 0.7,
            stagger: 0.12,
            clearProps: "opacity,transform",
          },
          "-=0.25",
        )
        .to(
          ".hero-subtitle",
          {
            y: 0,
            opacity: 1,
            duration: 0.5,
            clearProps: "opacity,transform",
          },
          "-=0.3",
        )
        .to(
          ".hero-cta > *",
          {
            y: 0,
            opacity: 1,
            duration: 0.5,
            stagger: 0.08,
            clearProps: "opacity,transform",
          },
          "-=0.25",
        )
        .to(
          ".hero-console",
          {
            y: 0,
            opacity: 1,
            duration: 0.8,
            ease: "power2.out",
            clearProps: "opacity,transform",
          },
          "-=0.3",
        );

      gsap.to(".hero-copy", {
        yPercent: -6,
        opacity: 0.35,
        ease: "none",
        scrollTrigger: {
          trigger: ref.current,
          start: "top top",
          end: "bottom top",
          scrub: 0.6,
        },
      });

      gsap.to(".hero-console-wrap", {
        yPercent: 10,
        ease: "none",
        scrollTrigger: {
          trigger: ref.current,
          start: "top top",
          end: "bottom top",
          scrub: 0.6,
        },
      });
    },
    { scope: ref },
  );

  return (
    <section ref={ref} id="top" className="relative isolate overflow-hidden">
      <AuroraBackground />
      <FloatingTags />
      <div className="relative z-10 mx-auto flex min-h-[100svh] w-full max-w-6xl flex-col px-4 pt-28 sm:px-6 sm:pt-32">
        <div className="hero-copy flex flex-1 flex-col items-center justify-center pt-10 pb-14 text-center sm:pt-14 sm:pb-20">
          <a
            href={hero.badge.href}
            className="hero-badge inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/10 py-1.5 pr-4 pl-1.5 text-sm text-white/90 shadow-[0_10px_30px_-16px_rgb(255_255_255/0.5)] backdrop-blur-md transition-colors hover:border-white/30 hover:bg-white/15 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white focus-visible:ring-offset-2 focus-visible:ring-offset-navy"
          >
            <Badge className="rounded-full bg-white px-2.5 text-ink">
              {hero.badge.tag}
            </Badge>
            <span>{hero.badge.label}</span>
            <ArrowRight className="size-4" aria-hidden="true" />
          </a>

          <h1 className="mt-7 text-[1.85rem] leading-[1.02] font-semibold tracking-[-0.04em] text-balance text-white min-[420px]:text-[2.25rem] sm:mt-8 sm:text-5xl md:text-6xl lg:text-7xl xl:text-[5.5rem]">
            <span className="hero-title-line block">{hero.title}</span>
            <span className="hero-title-line text-accent-gradient block italic">
              {hero.titleAccent}
            </span>
          </h1>

          <p className="hero-subtitle mt-6 max-w-[44rem] text-base leading-relaxed text-pretty text-white/80 sm:text-lg">
            {hero.subtitle}
          </p>

          <CtaButtons className="hero-cta mt-9" />
        </div>

        <div className="hero-console-wrap mb-16 sm:mb-24">
          <JudgeConsole className="hero-console" />
        </div>
      </div>
    </section>
  );
}
