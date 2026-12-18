"use client";

import { useRef } from "react";
import { useGSAP } from "@gsap/react";
import gsap from "gsap";

export function AuroraBackground() {
  const ref = useRef<HTMLDivElement>(null);

  useGSAP(
    () => {
      const band = ref.current?.querySelector<HTMLElement>("[data-glow-band]");
      if (!band) return;
      if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

      const tween = gsap.to(band, {
        x: 28,
        duration: 9,
        ease: "sine.inOut",
        repeat: -1,
        yoyo: true,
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
      className="pointer-events-none absolute inset-0 overflow-hidden"
    >
      <div className="hero-aurora absolute inset-0" />
      <div className="grid-lines-dark absolute inset-0 opacity-55" />
      <div className="hero-stars absolute inset-x-0 top-0 h-[60%]" />
      <div
        data-glow-band
        className="hero-glow-band absolute inset-x-[6%] top-[46%] h-48 rounded-full opacity-65 sm:h-64"
      />
      <div className="grain-overlay absolute inset-0 opacity-20" />
    </div>
  );
}
