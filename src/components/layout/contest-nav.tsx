"use client";

import { Suspense } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Code2, ListChecks, Trophy } from "lucide-react";
import { cn } from "cn";

const LINKS = [
  { href: "/problems", label: "Problems", icon: Code2 },
  { href: "/submissions", label: "Submissions", icon: ListChecks },
  { href: "/scoreboard", label: "Scoreboard", icon: Trophy },
] as const;

function NavLinks({ pathname }: { pathname: string | null }) {
  return (
    <>
      {LINKS.map((link) => {
        const active =
          pathname !== null &&
          (pathname === link.href || pathname.startsWith(`${link.href}/`));
        const Icon = link.icon;
        return (
          <Link
            key={link.href}
            href={link.href}
            aria-label={link.label}
            title={link.label}
            aria-current={active ? "page" : undefined}
            className={cn(
              "inline-flex h-9 items-center gap-1.5 rounded-lg px-3 text-sm font-medium transition-colors",
              active
                ? "bg-white/12 text-white"
                : "text-white/70 hover:bg-white/8 hover:text-white",
            )}
          >
            <Icon className="size-4" aria-hidden />
            <span className="hidden sm:inline">{link.label}</span>
          </Link>
        );
      })}
    </>
  );
}

function ActiveNavLinks() {
  const pathname = usePathname();
  return <NavLinks pathname={pathname} />;
}

export function ContestNav() {
  return (
    <header className="sticky top-0 z-40 border-b border-white/10 bg-navy/95 text-white backdrop-blur supports-backdrop-filter:bg-navy/80">
      <div className="mx-auto flex h-14 max-w-6xl items-center justify-between gap-4 px-4 sm:px-6">
        <Link href="/" className="flex items-center gap-2 text-sm font-semibold tracking-tight">
          <span className="grid size-7 place-items-center rounded-lg bg-brand-gradient font-mono text-xs">
            Y
          </span>
          <span className="hidden sm:inline">Yeraltı Judge</span>
          <span className="rounded-full border border-white/15 px-2 py-0.5 text-[10px] font-medium tracking-wide text-white/70 uppercase">
            Contest
          </span>
        </Link>
        <nav className="flex items-center gap-1" aria-label="Contest navigation">
          <Suspense fallback={<NavLinks pathname={null} />}>
            <ActiveNavLinks />
          </Suspense>
        </nav>
      </div>
    </header>
  );
}
