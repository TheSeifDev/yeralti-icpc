"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowUpRight, Gavel, MenuIcon, X } from "lucide-react";
import { cn } from "cn";
import { buttonVariants } from "@/components/ui/button";
import {
  Sheet,
  SheetClose,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";
import { content } from "./content";

const { brand, nav } = content;

const SCROLL_SPY_ORDER = [
  "features",
  "security",
  "how-it-works",
  "similarity",
  "faq",
] as const;

export function Navbar() {
  const [scrolled, setScrolled] = useState(false);
  const [active, setActive] = useState("");
  const [menuOpen, setMenuOpen] = useState(false);

  useEffect(() => {
    let frame = 0;

    const update = () => {
      frame = 0;
      setScrolled(window.scrollY > 24);

      let current = "";
      for (const id of SCROLL_SPY_ORDER) {
        const section = document.getElementById(id);
        if (!section) continue;
        const rect = section.getBoundingClientRect();
        if (rect.top <= 140 && rect.bottom > 140) {
          current = id;
        }
      }
      setActive(current);
    };

    const requestUpdate = () => {
      if (frame) return;
      frame = window.requestAnimationFrame(update);
    };

    update();
    window.addEventListener("scroll", requestUpdate, { passive: true });
    window.addEventListener("resize", requestUpdate);

    return () => {
      if (frame) window.cancelAnimationFrame(frame);
      window.removeEventListener("scroll", requestUpdate);
      window.removeEventListener("resize", requestUpdate);
    };
  }, []);

  return (
    <header className="fixed inset-x-0 top-0 z-50 px-4 pt-3 sm:px-6 sm:pt-4">
      <div className="mx-auto max-w-6xl">
        <div
          className={cn(
            "flex h-14 items-center justify-between gap-3 rounded-full border pr-2 pl-3 backdrop-blur-xl transition-[background-color,border-color,box-shadow] duration-300 sm:pl-4",
            scrolled
              ? "border-white/15 bg-navy/85 shadow-[0_22px_60px_-24px_rgb(7_11_42/0.95)]"
              : "border-white/10 bg-white/[0.06]",
          )}
        >
          <a
            href="#top"
            className="group flex shrink-0 items-center gap-2.5 rounded-full outline-none focus-visible:ring-2 focus-visible:ring-white/70"
          >
            <span className="relative flex size-9 items-center justify-center overflow-hidden rounded-xl bg-brand-gradient text-white shadow-[0_8px_24px_-8px_var(--indigo)] ring-1 ring-white/25 transition-transform duration-300 group-hover:scale-105">
              <Gavel className="size-[18px]" aria-hidden="true" />
            </span>
            <span className="flex items-center gap-2">
              <span className="text-[15px] font-semibold tracking-[-0.01em] text-white">
                {brand.name}
              </span>
              <span className="hidden items-center rounded-full border border-white/15 bg-white/10 px-2 py-0.5 text-[10px] font-semibold tracking-[0.14em] text-white/70 uppercase sm:inline-flex">
                {brand.badge}
              </span>
            </span>
          </a>

          <nav
            aria-label={nav.primaryLabel}
            className="hidden items-center rounded-full border border-white/10 bg-white/[0.04] p-1 lg:flex"
          >
            {nav.links.map((link) => {
              const id = link.href.slice(1);
              const isActive = active === id;
              return (
                <a
                  key={link.href}
                  href={link.href}
                  aria-current={isActive ? "location" : undefined}
                  className={cn(
                    "relative flex h-9 items-center rounded-full px-3.5 text-[13px] font-medium outline-none transition-colors duration-200 focus-visible:ring-2 focus-visible:ring-white/70",
                    isActive
                      ? "bg-white/12 text-white"
                      : "text-white/65 hover:text-white",
                  )}
                >
                  {link.label}
                  <span
                    aria-hidden="true"
                    className={cn(
                      "absolute bottom-1.5 left-1/2 size-1 -translate-x-1/2 rounded-full bg-lavender transition-all duration-300",
                      isActive ? "scale-100 opacity-100" : "scale-0 opacity-0",
                    )}
                  />
                </a>
              );
            })}
          </nav>

          <div className="hidden items-center gap-1.5 lg:flex">
            <Link
              href={nav.login.href}
              prefetch={false}
              className="inline-flex h-10 items-center rounded-full px-3.5 text-[13px] font-medium text-white/75 transition-colors hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/70"
            >
              {nav.login.label}
            </Link>
            <Link
              href={nav.cta.href}
              prefetch={false}
              className={cn(
                buttonVariants({ variant: "ghost" }),
                "group h-10 rounded-full border border-white/15 bg-white px-4 text-[13px] font-semibold text-ink shadow-[0_10px_30px_-14px_rgb(255_255_255/0.8)] transition-all duration-300 hover:-translate-y-0.5 hover:bg-lavender focus-visible:ring-white/70",
              )}
            >
              {nav.cta.label}
              <ArrowUpRight
                className="size-4 transition-transform duration-300 group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
                aria-hidden="true"
              />
            </Link>
          </div>

          <Sheet open={menuOpen} onOpenChange={setMenuOpen}>
            <SheetTrigger
              aria-label={nav.menuLabel}
              className="flex size-10 items-center justify-center rounded-full border border-white/15 bg-white/8 text-white transition-colors hover:bg-white/15 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/70 lg:hidden"
            >
              <MenuIcon className="size-5" aria-hidden="true" />
            </SheetTrigger>
            <SheetContent
              side="right"
              showCloseButton={false}
              className="w-[90%] overflow-hidden border-white/10 bg-navy p-0 text-white sm:max-w-sm"
            >
              <div
                aria-hidden="true"
                className="panel-aurora pointer-events-none absolute inset-0"
              />
              <div
                aria-hidden="true"
                className="grain-overlay pointer-events-none absolute inset-0 opacity-15"
              />
              <div className="relative flex h-full flex-col">
                <SheetHeader className="flex-row items-center border-b border-white/10 p-6 pr-16">
                  <div className="flex items-center gap-2.5">
                    <span className="flex size-9 items-center justify-center rounded-xl bg-brand-gradient text-white ring-1 ring-white/25">
                      <Gavel className="size-[18px]" aria-hidden="true" />
                    </span>
                    <SheetTitle className="text-base font-semibold tracking-[-0.01em] text-white">
                      {brand.name}
                    </SheetTitle>
                  </div>
                  <SheetDescription className="sr-only">
                    {nav.menuDescription}
                  </SheetDescription>
                </SheetHeader>

                <SheetClose
                  aria-label={nav.closeLabel}
                  className="absolute top-5 right-5 flex size-10 items-center justify-center rounded-full border border-white/15 bg-white/8 text-white transition-colors hover:bg-white/15 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/70"
                >
                  <X className="size-4" aria-hidden="true" />
                </SheetClose>

                <nav
                  aria-label={nav.mobileLabel}
                  className="flex flex-1 flex-col gap-1 overflow-y-auto px-5 py-8"
                >
                  {nav.links.map((link, index) => (
                    <a
                      key={link.href}
                      href={link.href}
                      onClick={() => setMenuOpen(false)}
                      className="group flex items-center justify-between rounded-2xl px-3 py-3.5 text-2xl font-semibold tracking-[-0.02em] text-white/80 transition-colors hover:bg-white/8 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/70"
                    >
                      <span>{link.label}</span>
                      <span className="font-mono text-[11px] font-normal tracking-widest text-white/35">
                        {String(index + 1).padStart(2, "0")}
                      </span>
                    </a>
                  ))}
                </nav>

                <div className="mt-auto flex flex-col gap-3 border-t border-white/10 p-5">
                  <Link
                    href={nav.login.href}
                    prefetch={false}
                    onClick={() => setMenuOpen(false)}
                    className="inline-flex h-12 w-full items-center justify-center rounded-full border border-white/15 bg-white/5 text-sm font-medium text-white transition-colors hover:bg-white/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/70"
                  >
                    {nav.login.label}
                  </Link>
                  <Link
                    href={nav.cta.href}
                    prefetch={false}
                    onClick={() => setMenuOpen(false)}
                    className={cn(
                      buttonVariants({ variant: "ghost" }),
                      "h-12 w-full rounded-full bg-white text-sm font-semibold text-ink hover:bg-lavender focus-visible:ring-white/70",
                    )}
                  >
                    {nav.cta.label}
                    <ArrowUpRight className="size-4" aria-hidden="true" />
                  </Link>
                </div>
              </div>
            </SheetContent>
          </Sheet>
        </div>
      </div>
    </header>
  );
}
