"use client";

import { useRef } from "react";
import { useGSAP } from "@gsap/react";
import gsap from "gsap";
import { MousePointer2 } from "lucide-react";
import { content } from "./content";

export function FloatingTags() {
  const ref = useRef<HTMLDivElement>(null);

  useGSAP(
    () => {
      if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
      const tags = gsap.utils.toArray<HTMLElement>(
        "[data-floating-tag]",
        ref.current,
      );
      const tweens = tags.map((tag, index) =>
        gsap.to(tag, {
          y: index === 0 ? -14 : 12,
          x: index === 0 ? 8 : -8,
          duration: index === 0 ? 6 : 7,
          ease: "sine.inOut",
          repeat: -1,
          yoyo: true,
          delay: index * 0.6,
        }),
      );
      const onVisibility = () => {
        if (document.hidden) tweens.forEach((tween) => tween.pause());
        else tweens.forEach((tween) => tween.resume());
      };
      if (document.hidden) tweens.forEach((tween) => tween.pause());
      document.addEventListener("visibilitychange", onVisibility);
      return () => document.removeEventListener("visibilitychange", onVisibility);
    },
    { scope: ref },
  );

  return (
    <div
      ref={ref}
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 z-10 hidden select-none xl:block"
    >
      {content.hero.floatingTags.map((tag, index) => (
        <div
          key={tag.label}
          data-floating-tag
          className={
            index === 0
              ? "absolute top-[27%] left-[4%] flex items-center gap-1.5"
              : "absolute top-[42%] right-[4%] flex items-center gap-1.5"
          }
        >
          <MousePointer2
            className="size-4 -rotate-12 fill-lavender text-lavender drop-shadow-[0_0_10px_var(--lavender)]"
            aria-hidden="true"
          />
          <span className="flex items-center gap-2 rounded-full border border-white/20 bg-navy/35 px-3.5 py-1.5 text-xs font-medium text-white shadow-[0_14px_40px_-16px_rgb(7_11_42/0.9)] backdrop-blur-xl">
            <span className="size-1.5 rounded-full bg-lavender" />
            {tag.label}
          </span>
        </div>
      ))}
    </div>
  );
}
