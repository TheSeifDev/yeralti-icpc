"use client";

import { useRef } from "react";
import { useGSAP } from "@gsap/react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { content } from "./content";
import { MarketingIcon } from "./icon";
import { Reveal } from "./reveal";
import { SectionLabel } from "./section-label";

gsap.registerPlugin(ScrollTrigger);

const { howItWorks } = content;

export function HowItWorks() {
  const ref = useRef<HTMLElement>(null);

  useGSAP(
    () => {
      if (!ref.current) return;
      if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

      const timeline = ref.current.querySelector<HTMLElement>(".timeline");
      if (!timeline) return;

      gsap.set(".timeline-step", { y: 32, opacity: 0 });
      gsap.set(".timeline-horizontal", { scaleX: 0 });
      gsap.set(".timeline-segment", { scaleY: 0 });

      gsap
        .timeline({
          scrollTrigger: { trigger: timeline, start: "top 78%", once: true },
          defaults: { ease: "power3.out" },
        })
        .to(".timeline-step", {
          y: 0,
          opacity: 1,
          duration: 0.8,
          stagger: 0.12,
          clearProps: "opacity,transform",
        })
        .to(
          ".timeline-horizontal",
          {
            scaleX: 1,
            duration: 1.1,
            ease: "power2.inOut",
            clearProps: "transform",
          },
          0,
        )
        .to(
          ".timeline-segment",
          {
            scaleY: 1,
            duration: 0.8,
            stagger: 0.12,
            ease: "power2.inOut",
            clearProps: "transform",
          },
          0,
        );
    },
    { scope: ref },
  );

  return (
    <section
      ref={ref}
      id="how-it-works"
      aria-labelledby="how-it-works-heading"
      className="relative scroll-mt-24 overflow-hidden py-24 sm:py-32"
    >
      <div
        aria-hidden="true"
        className="pointer-events-none absolute top-1/2 left-1/2 h-[34rem] w-[58rem] -translate-x-1/2 -translate-y-1/2 rounded-full bg-linear-to-r from-blue/8 via-indigo/10 to-violet/8 blur-3xl"
      />
      <div className="relative mx-auto max-w-6xl px-4 sm:px-6">
        <Reveal className="mx-auto max-w-2xl text-center">
          <div className="flex justify-center">
            <SectionLabel index={howItWorks.index}>
              {howItWorks.eyebrow}
            </SectionLabel>
          </div>
          <h2
            id="how-it-works-heading"
            className="mt-5 text-4xl leading-[1.02] font-semibold tracking-[-0.04em] text-balance text-ink sm:text-5xl lg:text-6xl"
          >
            {howItWorks.title}{" "}
            <span className="text-accent-gradient italic">
              {howItWorks.titleAccent}
            </span>
          </h2>
          <p className="mx-auto mt-4 max-w-lg text-base leading-relaxed text-pretty text-body">
            {howItWorks.description}
          </p>
        </Reveal>

        <div className="timeline relative mt-16">
          <div
            aria-hidden="true"
            className="timeline-horizontal absolute top-7 right-[12%] left-[12%] hidden h-px origin-left bg-linear-to-r from-blue/25 via-indigo/60 to-violet/25 lg:block"
          />

          <ol className="grid gap-10 lg:grid-cols-4 lg:gap-5">
            {howItWorks.steps.map((step, index) => (
              <li
                key={step.number}
                className="timeline-step group relative flex gap-4 lg:flex-col lg:items-center lg:gap-6"
              >
                {index < howItWorks.steps.length - 1 && (
                  <span
                    aria-hidden="true"
                    className="timeline-segment absolute top-14 -bottom-10 left-[calc(1.75rem-0.5px)] w-px origin-top bg-linear-to-b from-indigo/45 to-violet/20 lg:hidden"
                  />
                )}

                <span className="relative z-10 flex size-14 shrink-0 items-center justify-center rounded-2xl border border-white/80 bg-white text-indigo shadow-[0_18px_40px_-18px_var(--indigo)] ring-1 ring-indigo/10 transition-transform duration-300 group-hover:-translate-y-1">
                  <MarketingIcon name={step.icon} className="size-6" />
                </span>

                <div className="flex-1 rounded-[1.75rem] border border-white/70 bg-white/55 p-5 shadow-[0_28px_70px_-55px_var(--indigo)] backdrop-blur-md transition-all duration-300 group-hover:-translate-y-1 group-hover:border-white group-hover:bg-white/75 lg:w-full lg:p-6 lg:text-center">
                  <span className="inline-flex items-center rounded-full border border-indigo/15 bg-indigo/8 px-2.5 py-0.5 font-mono text-[10px] tracking-[0.18em] text-indigo">
                    {step.number}
                  </span>
                  <h3 className="mt-3 text-lg leading-snug font-semibold tracking-[-0.02em] text-balance text-ink">
                    {step.title}
                  </h3>
                  <p className="mt-2.5 text-sm leading-relaxed text-pretty text-body">
                    {step.description}
                  </p>
                </div>
              </li>
            ))}
          </ol>
        </div>
      </div>
    </section>
  );
}
