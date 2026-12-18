"use client";

import { useRef } from "react";
import { useGSAP } from "@gsap/react";
import gsap from "gsap";
import { MousePointer2 } from "lucide-react";
import { content } from "./content";

type TargetKey = "heading" | "cta" | "console";
type Point = { x: number; y: number };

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
        gsap.set(boxes, { opacity: 0, scale: 0.94 });
        setBoxGeometry(true);

        const rootRect = root.getBoundingClientRect();
        const intoRoot = (rect: DOMRect): Point => ({
          x: rect.left - rootRect.left,
          y: rect.top - rootRect.top,
        });
        const startA = intoRoot(cursorA.getBoundingClientRect());
        const startB = intoRoot(cursorB.getBoundingClientRect());
        const offset = (point: Point, start: Point): Point => ({
          x: point.x - start.x,
          y: point.y - start.y,
        });

        const rectOf = (key: TargetKey) => {
          const rect = entryFor(key).el.getBoundingClientRect();
          const rootNow = root.getBoundingClientRect();
          return {
            left: rect.left - rootNow.left,
            top: rect.top - rootNow.top,
            width: rect.width,
            height: rect.height,
          };
        };

        const headingTargetA = () => {
          const rect = rectOf("heading");
          return offset(
            { x: rect.left + 14, y: rect.top + rect.height - 46 },
            startA,
          );
        };
        const ctaTargetB = () => {
          const rect = rectOf("cta");
          return offset(
            { x: rect.left - 8, y: rect.top + rect.height + 6 },
            startB,
          );
        };
        const consoleTargetA = () => {
          const rect = rectOf("console");
          return offset({ x: rect.left + 56, y: rect.top + 30 }, startA);
        };
        const consoleTargetB = () => {
          const rect = rectOf("console");
          return offset(
            { x: rect.left + rect.width - 48, y: rect.top + 120 },
            startB,
          );
        };
        const rest = (): Point => ({ x: 0, y: 0 });

        const headingBox = entryFor("heading").box;
        const ctaBox = entryFor("cta").box;
        const consoleBox = entryFor("console").box;

        timeline = gsap.timeline({
          repeat: -1,
          repeatDelay: 0.35,
          defaults: { ease: "power2.inOut" },
        });

        const fly = (
          cursor: HTMLElement,
          from: () => Point,
          to: () => Point,
          duration: number,
          bend: number,
          at: number,
        ) => {
          const split = duration * 0.55;
          const via = (): Point => {
            const start = from();
            const end = to();
            const dx = end.x - start.x;
            const dy = end.y - start.y;
            const length = Math.hypot(dx, dy) || 1;
            return {
              x: (start.x + end.x) / 2 - (dy / length) * bend,
              y: (start.y + end.y) / 2 + (dx / length) * bend,
            };
          };
          timeline!
            .to(
              cursor,
              {
                x: () => via().x,
                y: () => via().y,
                duration: split,
                ease: "sine.inOut",
              },
              at,
            )
            .to(
              cursor,
              {
                x: () => to().x,
                y: () => to().y,
                duration: duration - split,
                ease: "sine.inOut",
              },
              at + split,
            );
        };

        const reveal = () => {
          setBoxGeometry(true);
          active = true;
        };

        fly(cursorA, rest, headingTargetA, 1.05, -20, 0.1);
        fly(cursorB, rest, ctaTargetB, 1.02, 20, 0.6);

        timeline
          .call(reveal, undefined, 1.16)
          .fromTo(
            rippleA,
            { scale: 0.35, opacity: 0.95 },
            {
              scale: 2.4,
              opacity: 0,
              duration: 0.5,
              ease: "power2.out",
              immediateRender: false,
            },
            1.2,
          )
          .fromTo(
            headingBox,
            { opacity: 0, scale: 0.94 },
            {
              opacity: 1,
              scale: 1,
              duration: 0.3,
              ease: "power3.out",
              immediateRender: false,
            },
            1.2,
          )
          .call(reveal, undefined, 1.64)
          .fromTo(
            rippleB,
            { scale: 0.35, opacity: 0.95 },
            {
              scale: 2.4,
              opacity: 0,
              duration: 0.5,
              ease: "power2.out",
              immediateRender: false,
            },
            1.68,
          )
          .fromTo(
            ctaBox,
            { opacity: 0, scale: 0.94 },
            {
              opacity: 1,
              scale: 1,
              duration: 0.3,
              ease: "power3.out",
              immediateRender: false,
            },
            1.68,
          )
          .to(
            [headingBox, ctaBox],
            { opacity: 0, duration: 0.24, ease: "power2.in" },
            3.0,
          );

        fly(cursorA, headingTargetA, consoleTargetA, 1.0, 22, 3.12);
        fly(cursorB, ctaTargetB, consoleTargetB, 1.04, -22, 3.18);

        timeline
          .call(reveal, undefined, 4.22)
          .fromTo(
            rippleA,
            { scale: 0.35, opacity: 0.95 },
            {
              scale: 2.4,
              opacity: 0,
              duration: 0.5,
              ease: "power2.out",
              immediateRender: false,
            },
            4.26,
          )
          .fromTo(
            consoleBox,
            { opacity: 0, scale: 0.94 },
            {
              opacity: 1,
              scale: 1,
              duration: 0.34,
              ease: "power3.out",
              immediateRender: false,
            },
            4.26,
          )
          .fromTo(
            rippleB,
            { scale: 0.35, opacity: 0.95 },
            {
              scale: 2.4,
              opacity: 0,
              duration: 0.5,
              ease: "power2.out",
              immediateRender: false,
            },
            4.38,
          )
          .to(
            cursorA,
            {
              x: () => consoleTargetA().x + 8,
              y: () => consoleTargetA().y - 6,
              duration: 0.85,
              ease: "sine.inOut",
              yoyo: true,
              repeat: 1,
            },
            4.46,
          )
          .to(
            cursorB,
            {
              x: () => consoleTargetB().x - 6,
              y: () => consoleTargetB().y + 4,
              duration: 0.88,
              ease: "sine.inOut",
              yoyo: true,
              repeat: 1,
            },
            4.52,
          )
          .to(consoleBox, { opacity: 0, duration: 0.24, ease: "power2.in" }, 6.38)
          .call(
            () => {
              active = false;
            },
            undefined,
            6.64,
          );

        fly(cursorA, consoleTargetA, rest, 0.95, -16, 6.48);
        fly(cursorB, consoleTargetB, rest, 1.0, 16, 6.52);

        timeline.set([rippleA, rippleB], { opacity: 0, scale: 0.35 }, 7.56);

        if (document.hidden) timeline.pause();
      };

      const scheduleBuild = () => {
        if (disposed) return;
        rebuildCall?.kill();
        rebuildCall = gsap.delayedCall(0.18, build);
      };

      started = true;
      build();

      const observer = new ResizeObserver(() => {
        if (started) scheduleBuild();
      });
      observer.observe(hero);

      const fontsReady = document.fonts?.ready;
      fontsReady?.then(() => {
        if (started && !disposed) setBoxGeometry(true);
      });

      const onVisibility = () => {
        if (!timeline) return;
        if (document.hidden) timeline.pause();
        else timeline.resume();
      };
      document.addEventListener("visibilitychange", onVisibility);

      return () => {
        disposed = true;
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
            className={`absolute right-0 -bottom-6 rounded-[4px] px-1 py-0.5 font-mono text-[9px] leading-none font-semibold whitespace-nowrap ${selection.chip}`}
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
