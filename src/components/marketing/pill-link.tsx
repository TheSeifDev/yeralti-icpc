import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { cn } from "cn";
import { buttonVariants } from "@/components/ui/button";
import type { LinkItem } from "./content";

export function PillLink({
  link,
  tone = "light",
  className,
}: {
  link: LinkItem;
  tone?: "light" | "ghost";
  className?: string;
}) {
  const classes = cn(
    buttonVariants({ variant: "ghost" }),
    "h-11 gap-2 rounded-full px-5 text-sm font-medium transition-transform duration-200 hover:-translate-y-0.5 focus-visible:ring-2 focus-visible:ring-offset-2",
    tone === "light"
      ? "border border-ink/15 bg-white/50 text-ink backdrop-blur hover:bg-white focus-visible:ring-indigo focus-visible:ring-offset-mist"
      : "text-white/85 hover:bg-white/10 hover:text-white focus-visible:ring-white focus-visible:ring-offset-transparent",
    className,
  );

  const inner = (
    <>
      {link.label}
      <ArrowRight className="size-4" aria-hidden="true" />
    </>
  );

  if (link.href.startsWith("/")) {
    return (
      <Link href={link.href} className={classes}>
        {inner}
      </Link>
    );
  }

  return (
    <a href={link.href} className={classes}>
      {inner}
    </a>
  );
}
