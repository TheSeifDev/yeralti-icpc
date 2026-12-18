import { Badge } from "@/components/ui/badge";
import { cn } from "cn";
import type { Status, Verdict } from "@/shared/schemas";

const STATUS_CLASS: Record<Status, string> = {
  queued: "border-slate-300 bg-slate-50 text-slate-600",
  compiling: "border-blue-200 bg-blue-50 text-blue-700",
  running: "border-indigo-200 bg-indigo-50 text-indigo-700",
  done: "border-emerald-200 bg-emerald-50 text-emerald-700",
  system_error: "border-destructive/30 bg-destructive/10 text-destructive",
};

const VERDICT_CLASS: Record<Verdict, string> = {
  AC: "border-emerald-200 bg-emerald-50 text-emerald-700",
  WA: "border-rose-200 bg-rose-50 text-rose-700",
  TLE: "border-amber-200 bg-amber-50 text-amber-800",
  MLE: "border-orange-200 bg-orange-50 text-orange-700",
  RTE: "border-violet-200 bg-violet-50 text-violet-700",
  CE: "border-slate-300 bg-slate-100 text-slate-700",
};

export function StatusPill({
  status,
  verdict,
  className,
}: {
  status: Status;
  verdict: Verdict | null;
  className?: string;
}) {
  const useVerdict = status === "done" && verdict !== null;
  const label = useVerdict ? verdict : status;
  return (
    <Badge
      variant="outline"
      className={cn(
        "font-mono text-[11px] tracking-wide uppercase",
        useVerdict ? VERDICT_CLASS[verdict] : STATUS_CLASS[status],
        className,
      )}
    >
      {label}
    </Badge>
  );
}
