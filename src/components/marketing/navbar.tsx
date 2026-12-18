"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Gavel, MenuIcon } from "lucide-react";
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

export function Navbar() {
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 40);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  const { nav, brand } = content;

  return (
    <header
      className={cn(
        "fixed inset-x-0 top-0 z-50 transition-colors duration-300",
        scrolled
          ? "border-b border-white/10 bg-navy/70 backdrop-blur-xl"
          : "border-b border-transparent bg-transparent",
      )}
    >
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-4 px-4 sm:px-6">
        <a
          href="#top"
          className="flex items-center gap-2.5 rounded-xl text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white focus-visible:ring-offset-2 focus-visible:ring-offset-navy"
        >
          <span className="flex size-9 items-center justify-center rounded-xl border border-white/15 bg-white/10 backdrop-blur-md">
            <Gavel className="size-4.5" aria-hidden="true" />
          </span>
          <span className="text-base font-semibold tracking-tight">
            {brand.name}
          </span>
        </a>

        <nav aria-label={nav.primaryLabel} className="hidden lg:block">
          <ul className="flex items-center gap-8">
            {nav.links.map((link) => (
              <li key={link.href}>
                <a
                  href={link.href}
                  className="rounded-md text-sm text-white/80 transition-colors hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white focus-visible:ring-offset-2 focus-visible:ring-offset-navy"
                >
                  {link.label}
                </a>
              </li>
            ))}
          </ul>
        </nav>

        <div className="hidden items-center gap-3 lg:flex">
          <Link
            href={nav.login.href}
            prefetch={false}
            className="rounded-md px-2 py-1.5 text-sm text-white/85 transition-colors hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white focus-visible:ring-offset-2 focus-visible:ring-offset-navy"
          >
            {nav.login.label}
          </Link>
          <Link
            href={nav.cta.href}
            prefetch={false}
            className={cn(
              buttonVariants({ variant: "ghost" }),
              "h-11 rounded-full bg-white px-5 text-sm font-medium text-ink transition-transform duration-200 hover:-translate-y-0.5 hover:bg-white/90 focus-visible:ring-2 focus-visible:ring-white focus-visible:ring-offset-2 focus-visible:ring-offset-navy",
            )}
          >
            {nav.cta.label}
          </Link>
        </div>

        <Sheet>
          <SheetTrigger
            aria-label={nav.menuLabel}
            className="inline-flex size-11 items-center justify-center rounded-full border border-white/20 bg-white/10 text-white backdrop-blur-md transition-colors hover:bg-white/15 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white focus-visible:ring-offset-2 focus-visible:ring-offset-navy lg:hidden"
          >
            <MenuIcon className="size-5" aria-hidden="true" />
          </SheetTrigger>
          <SheetContent
            side="right"
            className="border-ink/10 bg-white text-ink"
          >
            <SheetHeader>
              <SheetTitle className="text-ink">{nav.menuTitle}</SheetTitle>
              <SheetDescription className="sr-only">
                {nav.menuDescription}
              </SheetDescription>
            </SheetHeader>
            <nav aria-label={nav.mobileLabel} className="px-4">
              <ul className="flex flex-col">
                {nav.links.map((link) => (
                  <li key={link.href} className="border-b border-ink/10">
                    <SheetClose
                      render={<a href={link.href} />}
                      className="flex h-12 w-full items-center rounded-lg px-1 text-base font-medium text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo"
                    >
                      {link.label}
                    </SheetClose>
                  </li>
                ))}
              </ul>
            </nav>
            <div className="mt-auto flex flex-col gap-3 p-4">
              <SheetClose
                render={<Link href={nav.login.href} prefetch={false} />}
                className="flex h-12 w-full items-center justify-center rounded-full border border-ink/15 text-sm font-medium text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo"
              >
                {nav.login.label}
              </SheetClose>
              <SheetClose
                render={<Link href={nav.cta.href} prefetch={false} />}
                className="flex h-12 w-full items-center justify-center rounded-full bg-brand-gradient text-sm font-medium text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo focus-visible:ring-offset-2"
              >
                {nav.cta.label}
              </SheetClose>
            </div>
          </SheetContent>
        </Sheet>
      </div>
    </header>
  );
}
