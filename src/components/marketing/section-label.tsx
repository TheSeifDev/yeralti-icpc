import type { ReactNode } from "react";
import { cn } from "cn";

export function SectionLabel({
  index,
  children,
  tone = "light",
}: {
  index: string;
  children: ReactNode;
  tone?: "light" | "dark";
}) {
  return (
    <p
      className={cn(
        "flex items-center gap-3 text-xs font-semibold tracking-[0.18em] uppercase",
        tone === "light" ? "text-indigo" : "text-lavender",
      )}
    >
      <span
        className={cn(
          "inline-flex h-6 items-center rounded-full border px-2 font-mono text-[10px] tracking-widest",
          tone === "light"
            ? "border-indigo/20 bg-indigo/8"
            : "border-white/15 bg-white/10 text-white/85",
        )}
      >
        {index}
      </span>
      <span>{children}</span>
      <span
        aria-hidden="true"
        className={cn(
          "h-px w-8",
          tone === "light"
            ? "bg-linear-to-r from-indigo/50 to-transparent"
            : "bg-linear-to-r from-lavender/60 to-transparent",
        )}
      />
    </p>
  );
}
