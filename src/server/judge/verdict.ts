import type { Verdict } from "@/shared/schemas";

export interface IsolateMeta {
  status: string;
  exitCode: number | null;
  timeMs: number;
  memoryKb: number;
  oomKilled: boolean;
  killed: boolean;
  message: string;
}

export type RunDecision =
  | { kind: "system_error"; reason: string }
  | { kind: "done"; verdict: Verdict };

export function decideRunVerdict(
  meta: IsolateMeta,
  outputsMatch: (() => boolean) | null,
): RunDecision {
  if (meta.status === "XX") {
    return { kind: "system_error", reason: meta.message || "ISOLATE_ERROR" };
  }
  if (meta.oomKilled) {
    return { kind: "done", verdict: "MLE" };
  }
  if (meta.status === "TO") {
    return { kind: "done", verdict: "TLE" };
  }
  if (meta.status === "SG" || meta.status === "RE") {
    return { kind: "done", verdict: "RTE" };
  }
  if (meta.status !== "OK") {
    return { kind: "system_error", reason: meta.message || `ISOLATE_STATUS_${meta.status}` };
  }
  if (meta.exitCode !== null && meta.exitCode !== 0) {
    return { kind: "done", verdict: "RTE" };
  }
  if (outputsMatch === null) {
    return { kind: "system_error", reason: "OUTPUT_NOT_COMPARED" };
  }
  return { kind: "done", verdict: outputsMatch() ? "AC" : "WA" };
}
