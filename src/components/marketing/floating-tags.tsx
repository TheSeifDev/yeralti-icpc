"use client";

import { useRef } from "react";
import { useGSAP } from "@gsap/react";
import gsap from "gsap";
import { MousePointer2 } from "lucide-react";
import { content } from "./content";

type TargetKey = "heading" | "cta" | "console";

const SELECTIONS: {
  key: TargetKey;
  label: string;
  selector: string;
  pad: number;
  frame: string;
  chip: string;
}[] = [
  {
    key: "heading",
    label: "Heading",
    selector: ".hero-copy h1",
    pad: 8,
    frame: "rounded-2xl border-lavender/80",
    chip: "bg-lavender text-ink",
  },
  {
    key: "cta",
    label: "Buttons",
    selector: ".hero-cta",
    pad: 6,
    frame: "rounded-full border-blue/90",
    chip: "bg-blue text-white",
  },
  {
    key: "console",
    label: "Judge console",
    selector: ".hero-console",
    pad: 4,
    frame: "rounded-[1.9rem] border-lavender/70",
    chip: "bg-violet text-white",
  },
];

export function FloatingTags() {
  const ref = useRef<HTMLDivElement>(null);

  useGSAP(
    () => {
      const root = ref.current;
      if (!root) return;
      if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

      const hero = root.closest("section");
      if (!hero) return;

      const cursorA = root.querySelector<HTMLElement>('[data-cursor="a"]');
      const cursorB = root.querySelector<HTMLElement>('[data-cursor="b"]');
      const rippleA = root.querySelector<HTMLElement>('[data-ripple="a"]');
      const rippleB = root.querySelector<HTMLElement>('[data-ripple="b"]');
      if (!cursorA || !cursorB || !rippleA || !rippleB) return;

      const entries: {
        config: (typeof SELECTIONS)[number];
        el: HTMLElement;
        box: HTMLElement;
      }[] = [];
      for (const config of SELECTIONS) {
        const el = hero.querySelector<HTMLElement>(config.selector);
        const box = root.querySelector<HTMLElement>(
          `[data-selection="${config.key}"]`,
        );
        if (!el || !box) return;
        entries.push({ config, el, box });
      }
      const boxes = entries.map((entry) => entry.box);
      const entryFor = (key: TargetKey) =>
        entries.find((entry) => entry.config.key === key)!;

      let timeline: gsap.core.Timeline | null = null;
      let rebuildCall: gsap.core.Tween | null = null;
      let started = false;
      let active = false;
      let disposed = false;

      const setBoxGeometry = (updateSize: boolean) => {
        const rootRect = root.getBoundingClientRect();
        for (const { config, el, box } of entries) {
          const rect = el.getBoundingClientRect();
          gsap.set(box, {
            x: rect.left - rootRect.left - config.pad,
            y: rect.top - rootRect.top - config.pad,
            width: rect.width + config.pad * 2,
            height: rect.height + config.pad * 2,
          });
          if (updateSize) {
            const size = box.querySelector<HTMLElement>("[data-size]");
            if (size) {
              size.textContent = `${Math.round(rect.width)} × ${Math.round(rect.height)}`;
            }
          }
        }
      };

      const syncBoxPosition = () => {
        const rootRect = root.getBoundingClientRect();
        for (const { config, el, box } of entries) {
          const rect = el.getBoundingClientRect();
          gsap.set(box, {
            x: rect.left - rootRect.left - config.pad,
            y: rect.top - rootRect.top - config.pad,
          });
        }
      };

      const tick = () => {
        if (active) syncBoxPosition();
      };
      gsap.ticker.add(tick);

      const build = () => {
        if (disposed) return;
        if (root.getClientRects().length === 0) {
          timeline?.kill();
          timeline = null;
          return;
        }

        timeline?.kill();
        active = false;
        gsap.set([cursorA, cursorB], { x: 0, y: 0 });
        gsap.set([rippleA, rippleB], { opacity: 0, scale: 0.35 });
        gsap.set(boxes, { opacity: 0, scale: 0.96 });
        setBoxGeometry(true);

        const rootRect = root.getBoundingClientRect();
        const originA = cursorA.getBoundingClientRect();
        const originB = cursorB.getBoundingClientRect();
        const intoRoot = (rect: DOMRect) => ({
          x: rect.left - rootRect.left,
          y: rect.top - rootRect.top,
        });
        const startA = intoRoot(originA);
        const startB = intoRoot(originB);
        const offset = (
          point: { x: number; y: number },
          start: { x: number; y: number },
        ) => ({ x: point.x - start.x, y: point.y - start.y });

        const rectOf = (key: TargetKey) => {
          const rect = entryFor(key).el.getBoundingClientRect();
          return {
            left: rect.left - rootRect.left,
            top: rect.top - rootRect.top,
            width: rect.width,
            height: rect.height,
          };
        };
        const heading = rectOf("heading");
        const cta = rectOf("cta");
        const consoleRect = rectOf("console");

        const toHeading = offset(
          {
            x: heading.left + 14,
            y: heading.top + heading.height - 46,
          },
          startA,
        );
        const toCta = offset(
          {
            x: cta.left - 8,
            y: cta.top + cta.height + 6,
          },
          startB,
        );
        const toConsoleA = offset(
          {
            x: consoleRect.left + 56,
            y: consoleRect.top + 30,
          },
          startA,
        );
        const toConsoleB = offset(
          {
            x: consoleRect.left + consoleRect.width - 48,
            y: consoleRect.top + 120,
          },
          startB,
        );

        const headingBox = entryFor("heading").box;
        const ctaBox = entryFor("cta").box;
        const consoleBox = entryFor("console").box;

        timeline = gsap.timeline({
          repeat: -1,
          repeatDelay: 0.7,
          defaults: { ease: "power2.inOut" },
        });

        timeline
          .to({}, { duration: 0.35 })
          .to(cursorA, { ...toHeading, duration: 1.5 }, 0.35)
          .call(() => { active = true; }, undefined, 1.78)
          .fromTo(
            rippleA,
            { scale: 0.35, opacity: 0.95 },
            {
              scale: 2.4,
              opacity: 0,
              duration: 0.55,
              ease: "power2.out",
              immediateRender: false,
            },
            1.82,
          )
          .to(
            headingBox,
            { opacity: 1, scale: 1, duration: 0.3, ease: "power2.out" },
            1.82,
          )
          .to(cursorB, { ...toCta, duration: 1.5 }, 1.05)
          .fromTo(
            rippleB,
            { scale: 0.35, opacity: 0.95 },
            {
              scale: 2.4,
              opacity: 0,
              duration: 0.55,
              ease: "power2.out",
              immediateRender: false,
            },
            2.52,
          )
          .to(
            ctaBox,
            { opacity: 1, scale: 1, duration: 0.3, ease: "power2.out" },
            2.52,
          )
          .to(
            [headingBox, ctaBox],
            { opacity: 0, duration: 0.28, ease: "power2.in" },
            4.15,
          )
          .to(cursorA, { ...toConsoleA, duration: 1.4 }, 4.4)
          .to(cursorB, { ...toConsoleB, duration: 1.5 }, 4.45)
          .fromTo(
            rippleA,
            { scale: 0.35, opacity: 0.95 },
            {
              scale: 2.4,
              opacity: 0,
              duration: 0.55,
              ease: "power2.out",
              immediateRender: false,
            },
            5.78,
          )
          .fromTo(
            rippleB,
            { scale: 0.35, opacity: 0.95 },
            {
              scale: 2.4,
              opacity: 0,
              duration: 0.55,
              ease: "power2.out",
              immediateRender: false,
            },
            5.92,
          )
          .to(
            consoleBox,
            { opacity: 1, scale: 1, duration: 0.32, ease: "power2.out" },
            5.8,
          )
          .to(
            cursorA,
            {
              x: toConsoleA.x + 8,
              y: toConsoleA.y - 6,
              duration: 1.35,
              ease: "sine.inOut",
              yoyo: true,
              repeat: 1,
            },
            6.35,
          )
          .to(
            cursorB,
            {
              x: toConsoleB.x - 6,
              y: toConsoleB.y + 4,
              duration: 1.45,
              ease: "sine.inOut",
              yoyo: true,
              repeat: 1,
            },
            6.45,
          )
          .to(
            consoleBox,
            { opacity: 0, duration: 0.35, ease: "power2.in" },
            9.45,
          )
          .call(() => { active = false; }, undefined, 9.82)
          .to(cursorA, { x: 0, y: 0, duration: 1.8 }, 9.55)
          .to(cursorB, { x: 0, y: 0, duration: 1.8 }, 9.6)
          .set([rippleA, rippleB], { opacity: 0, scale: 0.35 }, 11.4);

        if (document.hidden) timeline.pause();
      };

      const scheduleBuild = () => {
        if (disposed) return;
        rebuildCall?.kill();
        rebuildCall = gsap.delayedCall(0.18, build);
      };

      const initCall = gsap.delayedCall(2.35, () => {
        if (disposed) return;
        started = true;
        build();
      });

      const observer = new ResizeObserver(() => {
        if (started) scheduleBuild();
      });
      observer.observe(hero);

      const fontsReady = document.fonts?.ready;
      fontsReady?.then(() => {
        if (started) scheduleBuild();
      });

      const onVisibility = () => {
        if (!timeline) return;
        if (document.hidden) timeline.pause();
        else timeline.resume();
      };
      document.addEventListener("visibilitychange", onVisibility);

      return () => {
        disposed = true;
        initCall.kill();
        rebuildCall?.kill();
        timeline?.kill();
        observer.disconnect();
        gsap.ticker.remove(tick);
        document.removeEventListener("visibilitychange", onVisibility);
      };
    },
    { scope: ref },
  );

  const [teammate, judge] = content.hero.floatingTags;

  return (
    <div
      ref={ref}
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 z-20 hidden select-none xl:block"
    >
      {SELECTIONS.map((selection) => (
        <div
          key={selection.key}
          data-selection={selection.key}
          className={`absolute top-0 left-0 border bg-white/[0.03] opacity-0 will-change-transform ${selection.frame}`}
        >
          <span className="absolute -top-[3px] -left-[3px] size-1.5 rounded-[2px] border border-ink/25 bg-white" />
          <span className="absolute -top-[3px] -right-[3px] size-1.5 rounded-[2px] border border-ink/25 bg-white" />
          <span className="absolute -bottom-[3px] -left-[3px] size-1.5 rounded-[2px] border border-ink/25 bg-white" />
          <span className="absolute -right-[3px] -bottom-[3px] size-1.5 rounded-[2px] border border-ink/25 bg-white" />
          <span
            className={`absolute -top-6 left-0 rounded-[5px] px-1.5 py-0.5 text-[10px] leading-none font-semibold whitespace-nowrap shadow-[0_6px_18px_-6px_rgb(0_0_0/0.6)] ${selection.chip}`}
          >
            {selection.label}
          </span>
          <span
            data-size
            className={`absolute -bottom-6 right-0 rounded-[4px] px-1 py-0.5 font-mono text-[9px] leading-none font-semibold whitespace-nowrap ${selection.chip}`}
          />
        </div>
      ))}

      <div
        data-cursor="a"
        className="absolute top-[26%] left-[4%] flex items-start gap-1.5 will-change-transform"
      >
        <span className="relative block">
          <MousePointer2
            className="size-4 -rotate-12 fill-lavender text-lavender drop-shadow-[0_0_10px_var(--lavender)]"
            aria-hidden="true"
          />
          <span
            data-ripple="a"
            className="absolute -top-2 -left-2 block size-5 rounded-full border border-lavender/80 opacity-0"
          />
        </span>
        <span className="flex items-center gap-2 rounded-full border border-white/15 bg-navy/75 px-3 py-1.5 text-xs font-medium text-white shadow-[0_14px_40px_-16px_rgb(7_11_42/0.9)]">
          <span className="size-1.5 rounded-full bg-lavender" />
          {teammate.label}
        </span>
      </div>

      <div
        data-cursor="b"
        className="absolute top-[41%] right-[4%] flex items-start gap-1.5 will-change-transform"
      >
        <span className="relative block">
          <MousePointer2
            className="size-4 -rotate-12 fill-white text-white drop-shadow-[0_0_10px_rgb(255_255_255/0.65)]"
            aria-hidden="true"
          />
          <span
            data-ripple="b"
            className="absolute -top-2 -left-2 block size-5 rounded-full border border-white/80 opacity-0"
          />
        </span>
        <span className="flex items-center gap-2 rounded-full border border-white/15 bg-navy/75 px-3 py-1.5 text-xs font-medium text-white shadow-[0_14px_40px_-16px_rgb(7_11_42/0.9)]">
          <span className="size-1.5 rounded-full bg-white" />
          {judge.label}
        </span>
      </div>
    </div>
  );
}
