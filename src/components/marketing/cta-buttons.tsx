import Link from "next/link";
import { ArrowRight, PlayCircle } from "lucide-react";
import { cn } from "cn";
import { buttonVariants } from "@/components/ui/button";
import { content } from "./content";

export function CtaButtons({ className }: { className?: string }) {
  const { primaryCta, secondaryCta } = content.hero;

  return (
    <div
      className={cn(
        "flex w-full flex-col items-center justify-center gap-3 sm:w-auto sm:flex-row",
        className,
      )}
    >
      <Link
        href={primaryCta.href}
        prefetch={false}
        className={cn(
          buttonVariants({ variant: "ghost" }),
          "group/cta relative isolate h-12 w-full justify-center gap-2 rounded-full border-0 bg-brand-gradient px-6 text-base font-medium text-white transition-transform duration-200 after:absolute after:inset-0 after:-z-10 after:rounded-full after:bg-brand-gradient after:opacity-60 after:blur-lg after:transition-opacity hover:-translate-y-0.5 hover:after:opacity-100 focus-visible:ring-2 focus-visible:ring-white focus-visible:ring-offset-2 focus-visible:ring-offset-navy sm:w-auto",
        )}
      >
        {primaryCta.label}
        <ArrowRight
          className="size-4 transition-transform duration-200 group-hover/cta:translate-x-0.5"
          aria-hidden="true"
        />
      </Link>
      <a
        href={secondaryCta.href}
        className={cn(
          buttonVariants({ variant: "ghost" }),
          "h-12 w-full justify-center gap-2 rounded-full border border-white/25 bg-white/10 px-6 text-base font-medium text-white backdrop-blur-md transition-transform duration-200 hover:-translate-y-0.5 hover:bg-white/15 focus-visible:ring-2 focus-visible:ring-white focus-visible:ring-offset-2 focus-visible:ring-offset-navy sm:w-auto",
        )}
      >
        <PlayCircle className="size-4" aria-hidden="true" />
        {secondaryCta.label}
      </a>
    </div>
  );
}
