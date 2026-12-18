import Link from "next/link";
import { ArrowDown, ArrowRight } from "lucide-react";
import { cn } from "cn";
import { buttonVariants } from "@/components/ui/button";
import { content } from "./content";

export function CtaButtons({
  className,
  tone = "hero",
}: {
  className?: string;
  tone?: "hero" | "final";
}) {
  const { primaryCta, secondaryCta } =
    tone === "final" ? content.finalCta : content.hero;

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
          "group/cta relative isolate h-12 w-full justify-center gap-2 rounded-full px-6 text-base font-medium transition-all duration-200 hover:-translate-y-0.5 focus-visible:ring-2 focus-visible:ring-white focus-visible:ring-offset-2 focus-visible:ring-offset-navy sm:w-auto",
          tone === "hero"
            ? "border border-white/15 bg-brand-gradient text-white shadow-[0_22px_55px_-22px_var(--violet)] hover:text-white after:absolute after:inset-0 after:-z-10 after:rounded-full after:bg-brand-gradient after:opacity-70 after:blur-lg after:transition-opacity hover:after:opacity-100"
            : "bg-white text-ink shadow-[0_22px_55px_-20px_rgb(255_255_255/0.6)] hover:bg-lavender hover:text-ink",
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
          "h-12 w-full justify-center gap-2 rounded-full border border-white/25 bg-white/10 px-6 text-base font-medium text-white backdrop-blur-md transition-all duration-200 hover:-translate-y-0.5 hover:border-white/35 hover:bg-white/15 hover:text-white focus-visible:ring-2 focus-visible:ring-white focus-visible:ring-offset-2 focus-visible:ring-offset-navy sm:w-auto",
        )}
      >
        <ArrowDown className="size-4" aria-hidden="true" />
        {secondaryCta.label}
      </a>
    </div>
  );
}
