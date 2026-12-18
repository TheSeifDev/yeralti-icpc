"use client";

import { useRef } from "react";
import { useGSAP } from "@gsap/react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";

gsap.registerPlugin(ScrollTrigger);

export function FooterWordmark({ label }: { label: string }) {
  const ref = useRef<HTMLDivElement>(null);

  useGSAP(
    () => {
      if (!ref.current) return;
      if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

      gsap.fromTo(
        ref.current,
        { yPercent: 24, xPercent: -2 },
        {
          yPercent: 0,
          xPercent: 0,
          ease: "none",
          scrollTrigger: {
            trigger: ref.current.closest("footer") ?? ref.current,
            start: "top bottom",
            end: "bottom bottom",
            scrub: 0.8,
          },
        },
      );
    },
    { scope: ref },
  );

  return (
    <div
      ref={ref}
      aria-hidden="true"
      className="pointer-events-none absolute inset-x-0 -bottom-2 text-center text-[13vw] leading-none font-semibold tracking-[-0.06em] whitespace-nowrap text-white/[0.07] select-none sm:-bottom-4"
    >
      {label}
    </div>
  );
}
