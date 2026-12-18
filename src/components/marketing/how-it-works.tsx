"use client";

import { useRef } from "react";
import { useGSAP } from "@gsap/react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { content } from "./content";
import { MarketingIcon } from "./icon";
import { Reveal } from "./reveal";

gsap.registerPlugin(ScrollTrigger);

export function HowItWorks() {
  const ref = useRef<HTMLElement>(null);
  const { howItWorks } = content;

  useGSAP(
    () => {
      const root = ref.current;
      if (!root) return;
      if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
      const timeline = root.querySelector(".timeline");
      if (!timeline) return;
      const q = gsap.utils.selector(root);
      const trigger = {
        trigger: timeline,
        start: "top 75%",
        once: true,
      };
      gsap.from(q(".timeline-step"), {
        y: 24,
        opacity: 0,
        duration: 0.7,
        ease: "power2.out",
        stagger: 0.12,
        scrollTrigger: trigger,
      });
      gsap.fromTo(
        q(".timeline-horizontal"),
        { scaleX: 0 },
        { scaleX: 1, duration: 1.1, ease: "power2.inOut", scrollTrigger: trigger },
      );
      gsap.fromTo(
        q(".timeline-segment"),
        { scaleY: 0 },
        {
          scaleY: 1,
          duration: 0.5,
          ease: "power2.out",
          stagger: 0.15,
          scrollTrigger: trigger,
        },
      );
    },
    { scope: ref },
  );

  return (
    <section
      ref={ref}
      id="how-it-works"
      aria-labelledby="how-heading"
      className="relative scroll-mt-24 py-20 sm:py-28"
    >
      <div className="mx-auto max-w-6xl px-4 sm:px-6">
        <Reveal className="mx-auto max-w-2xl text-center">
          <p className="text-sm font-semibold tracking-wide text-indigo uppercase">
            {howItWorks.eyebrow}
          </p>
          <h2
            id="how-heading"
            className="mt-4 text-3xl leading-[1.05] font-semibold tracking-[-0.03em] text-balance text-ink sm:text-4xl lg:text-5xl"
          >
            {howItWorks.title}{" "}
            <span className="text-accent-gradient italic">
              {howItWorks.titleAccent}
            </span>
          </h2>
          <p className="mx-auto mt-4 max-w-xl text-base leading-relaxed text-pretty text-body">
            {howItWorks.description}
          </p>
        </Reveal>

        <div className="timeline relative mt-16">
          <div
            aria-hidden="true"
            className="timeline-horizontal pointer-events-none absolute top-7 right-[12%] left-[12%] hidden h-px origin-left bg-linear-to-r from-blue/30 via-indigo/50 to-violet/30 lg:block"
          />
          <div className="relative grid gap-10 lg:grid-cols-4 lg:gap-6">
            {howItWorks.steps.map((step, index) => (
              <div
                key={step.number}
                className="timeline-step relative flex gap-4 lg:flex-col lg:items-center lg:gap-5 lg:text-center"
              >
                {index < howItWorks.steps.length - 1 ? (
                  <span
                    aria-hidden="true"
                    className="timeline-segment absolute top-14 -bottom-10 left-[calc(1.75rem-0.5px)] w-px origin-top bg-linear-to-b from-indigo/30 to-violet/30 lg:hidden"
                  />
                ) : null}
                <div className="relative z-10 flex size-14 shrink-0 items-center justify-center rounded-full border border-white bg-white text-indigo shadow-[0_10px_30px_-12px_var(--indigo)]">
                  <MarketingIcon name={step.icon} className="size-6" />
                </div>
                <div>
                  <span className="text-xs font-semibold tracking-widest text-indigo">
                    {step.number}
                  </span>
                  <h3 className="mt-1 text-lg leading-snug font-semibold text-ink">
                    {step.title}
                  </h3>
                  <p className="mt-2 text-sm leading-relaxed text-body">
                    {step.description}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
