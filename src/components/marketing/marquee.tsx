"use client";

import { useRef } from "react";
import { useGSAP } from "@gsap/react";
import gsap from "gsap";
import { content } from "./content";

function MarqueeRow() {
  return (
    <ul className="flex shrink-0 items-center gap-8 pr-8 sm:gap-12 sm:pr-12">
      {content.marquee.items.map((item) => (
        <li
          key={item}
          className="flex items-center gap-8 text-sm font-medium tracking-[0.18em] text-ink/60 uppercase sm:gap-12 sm:text-base"
        >
          <span className="whitespace-nowrap">{item}</span>
          <span
            aria-hidden="true"
            className="size-1.5 shrink-0 rounded-full bg-linear-to-r from-blue to-violet"
          />
        </li>
      ))}
    </ul>
  );
}

export function Marquee() {
  const ref = useRef<HTMLDivElement>(null);

  useGSAP(
    () => {
      const track = ref.current?.querySelector<HTMLElement>(
        "[data-marquee-track]",
      );
      if (!track) return;
      if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

      const tween = gsap.to(track, {
        xPercent: -50,
        duration: 32,
        ease: "none",
        repeat: -1,
      });
      const onVisibility = () => {
        if (document.hidden) tween.pause();
        else tween.resume();
      };
      if (document.hidden) tween.pause();
      document.addEventListener("visibilitychange", onVisibility);
      return () => document.removeEventListener("visibilitychange", onVisibility);
    },
    { scope: ref },
  );

  return (
    <div
      ref={ref}
      aria-hidden="true"
      className="marquee-mask relative overflow-hidden border-y border-ink/8 bg-white/45 py-4 backdrop-blur-sm sm:py-5"
    >
      <div
        data-marquee-track
        className="flex w-max items-center will-change-transform"
      >
        <MarqueeRow />
        <MarqueeRow />
      </div>
    </div>
  );
}
