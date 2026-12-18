"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { Eye, Inbox, Loader2, RefreshCw } from "lucide-react";
import { apiFetch } from "@/components/contest/api";
import { formatMemory, formatMs, formatUtc } from "@/components/contest/format";
import { StatusPill } from "@/components/contest/status-pill";
import { Button, buttonVariants } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Skeleton } from "@/components/ui/skeleton";
import {
  submissionStreamEventSchema,
  type ContestantSubmissionDetail,
  type ContestantSubmissionSummary,
  type ProblemSummary,
} from "@/shared/schemas";

interface SubmissionsResponse {
  items: ContestantSubmissionSummary[];
}

function detailErrorMessage(err: unknown): string {
  return err instanceof Error ? err.message : "Could not load this submission.";
}

export default function SubmissionsPage() {
  const [items, setItems] = useState<ContestantSubmissionSummary[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [problemCodes, setProblemCodes] = useState<Record<string, string>>({});
  const [streamConnected, setStreamConnected] = useState(false);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [detail, setDetail] = useState<ContestantSubmissionDetail | null>(null);
  const [detailLoading, setDetailLoading] = useState(false);
  const [detailError, setDetailError] = useState<string | null>(null);
  const selectedIdRef = useRef<string | null>(null);

  const fetchList = useCallback(async () => {
    const data = await apiFetch<SubmissionsResponse>("/api/submissions");
    return data.items;
  }, []);

  const load = useCallback(async () => {
    try {
      const nextItems = await fetchList();
      setItems(nextItems);
      setError(null);
    } catch (err) {
      setItems(null);
      setError(err instanceof Error ? err.message : "Could not load submissions.");
    }
  }, [fetchList]);

  useEffect(() => {
    let active = true;
    fetchList()
      .then((nextItems) => {
        if (!active) return;
        setItems(nextItems);
        setError(null);
      })
      .catch((err: unknown) => {
        if (!active) return;
        setItems(null);
        setError(err instanceof Error ? err.message : "Could not load submissions.");
      });
    apiFetch<{ items: ProblemSummary[] }>("/api/problems")
      .then((data) => {
        if (!active) return;
        setProblemCodes(Object.fromEntries(data.items.map((problem) => [problem.id, problem.code])));
      })
      .catch(() => {
        // Problem labels are optional; fall back to a short id.
      });
    return () => {
      active = false;
    };
  }, [fetchList]);

  useEffect(() => {
    let disposed = false;
    let connected = false;
    let source: EventSource | null = null;
    let intervalId: ReturnType<typeof setInterval> | null = null;

    const applyEvent = (event: { id: string; status: ContestantSubmissionSummary["status"]; verdict: ContestantSubmissionSummary["verdict"] }) => {
      setItems((previous) =>
        previous
          ? previous.map((item) =>
              item.id === event.id
                ? { ...item, status: event.status, verdict: event.verdict }
                : item,
            )
          : previous,
      );
      setDetail((previous) =>
        previous && previous.id === event.id
          ? { ...previous, status: event.status, verdict: event.verdict }
          : previous,
      );
    };

    const poll = async () => {
      if (connected || disposed) return;
      try {
        const data = await apiFetch<SubmissionsResponse>("/api/submissions");
        if (disposed) return;
        setItems(data.items);
        setError(null);
        setDetail((previous) => {
          if (!previous) return previous;
          const summary = data.items.find((item) => item.id === previous.id);
          return summary
            ? { ...previous, status: summary.status, verdict: summary.verdict }
            : previous;
        });
      } catch {
        // Keep the last known list; the next poll or reconnect retries.
      }
    };

    if (typeof EventSource === "undefined") {
      intervalId = setInterval(() => void poll(), 3000);
    } else {
      source = new EventSource("/api/submissions/stream");
      source.onopen = () => {
        connected = true;
        if (!disposed) setStreamConnected(true);
      };
      source.onerror = () => {
        connected = false;
        if (!disposed) setStreamConnected(false);
      };
      source.addEventListener("submission", (message) => {
        try {
          const parsed = submissionStreamEventSchema.parse(
            JSON.parse((message as MessageEvent<string>).data),
          );
          applyEvent(parsed);
        } catch {
          // Ignore malformed events; polling remains available.
        }
      });
      intervalId = setInterval(() => void poll(), 3000);
    }

    return () => {
      disposed = true;
      source?.close();
      if (intervalId) clearInterval(intervalId);
    };
  }, []);

  async function openDetail(id: string) {
    selectedIdRef.current = id;
    setSelectedId(id);
    setDetail(null);
    setDetailError(null);
    setDetailLoading(true);
    try {
      const data = await apiFetch<{ submission: ContestantSubmissionDetail }>(
        `/api/submissions/${encodeURIComponent(id)}`,
      );
      if (selectedIdRef.current === id) setDetail(data.submission);
    } catch (err) {
      if (selectedIdRef.current === id) setDetailError(detailErrorMessage(err));
    } finally {
      if (selectedIdRef.current === id) setDetailLoading(false);
    }
  }

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
      <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs font-semibold tracking-[0.18em] text-blue uppercase">Contest</p>
          <h1 className="mt-1 text-3xl font-semibold tracking-tight">My submissions</h1>
          <p className="mt-1 text-sm text-muted">
            Track your solutions while they are queued, compiled, and judged.
          </p>
        </div>
        <div className="flex items-center gap-3">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-border bg-white px-2.5 py-1 text-xs text-muted">
            <span
              className={
                streamConnected
                  ? "size-1.5 rounded-full bg-emerald-500"
                  : "size-1.5 rounded-full bg-amber-500"
              }
              aria-hidden
            />
            {streamConnected ? "Live updates" : "Polling updates"}
          </span>
          <Button variant="outline" size="sm" onClick={() => void load()}>
            <RefreshCw className="size-4" aria-hidden />
            Refresh
          </Button>
        </div>
      </div>

      {error ? (
        <div role="alert" className="rounded-xl border border-destructive/25 bg-white p-6 text-sm">
          <p className="font-medium text-destructive">Could not load submissions</p>
          <p className="mt-1 text-muted">{error}</p>
          <Button
            className="mt-4"
            size="sm"
            onClick={() => {
              setError(null);
              void load();
            }}
          >
            Try again
          </Button>
        </div>
      ) : items === null ? (
        <div className="space-y-3 rounded-xl border border-border bg-white p-4" aria-busy="true">
          {[0, 1, 2, 3, 4].map((key) => (
            <Skeleton key={key} className="h-12 w-full rounded-lg" />
          ))}
        </div>
      ) : items.length === 0 ? (
        <div className="rounded-xl border border-dashed border-border bg-white p-10 text-center">
          <Inbox className="mx-auto size-8 text-muted" aria-hidden />
          <h2 className="mt-3 text-lg font-semibold">No submissions yet</h2>
          <p className="mt-1 text-sm text-muted">Pick a problem and send your first solution.</p>
          <Link href="/problems" className={buttonVariants({ size: "sm", className: "mt-4" })}>
            Browse problems
          </Link>
        </div>
      ) : (
        <div className="overflow-hidden rounded-xl border border-border bg-white">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[720px] text-sm">
              <thead className="border-b border-border bg-mist/70 text-left text-xs tracking-wide text-muted uppercase">
                <tr>
                  <th scope="col" className="px-4 py-3 font-semibold">Problem</th>
                  <th scope="col" className="px-4 py-3 font-semibold">Language</th>
                  <th scope="col" className="px-4 py-3 font-semibold">Status</th>
                  <th scope="col" className="px-4 py-3 font-semibold">Time</th>
                  <th scope="col" className="px-4 py-3 font-semibold">Memory</th>
                  <th scope="col" className="px-4 py-3 font-semibold">Submitted</th>
                  <th scope="col" className="px-4 py-3 text-right font-semibold">Details</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {items.map((item) => {
                  const active =
                    item.status === "queued" ||
                    item.status === "compiling" ||
                    item.status === "running";
                  return (
                    <tr key={item.id} className="transition hover:bg-mist/50">
                      <td className="px-4 py-3">
                        <span className="inline-flex items-center gap-2">
                          <span className="rounded-md bg-navy px-2 py-0.5 font-mono text-xs font-semibold text-white">
                            {problemCodes[item.problemId] ?? item.problemId.slice(0, 8)}
                          </span>
                          <span className="font-mono text-[11px] text-muted">
                            {item.id.slice(0, 8)}
                          </span>
                        </span>
                      </td>
                      <td className="px-4 py-3 text-muted">
                        {item.language === "cpp" ? "C++17" : "Python 3"}
                      </td>
                      <td className="px-4 py-3">
                        <span className="inline-flex items-center gap-1.5">
                          {active ? (
                            <Loader2 className="size-3.5 animate-spin text-blue" aria-hidden />
                          ) : null}
                          <StatusPill status={item.status} verdict={item.verdict} />
                        </span>
                      </td>
                      <td className="px-4 py-3 text-muted">{formatMs(item.timeMs)}</td>
                      <td className="px-4 py-3 text-muted">{formatMemory(item.memoryKb)}</td>
                      <td className="px-4 py-3 text-xs text-muted">
                        {formatUtc(item.createdAt)}
                      </td>
                      <td className="px-4 py-3 text-right">
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => void openDetail(item.id)}
                          aria-label={`View submission ${item.id.slice(0, 8)}`}
                        >
                          <Eye className="size-4" aria-hidden />
                          View
                        </Button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      <Dialog
        open={selectedId !== null}
        onOpenChange={(open) => {
          if (!open) {
            selectedIdRef.current = null;
            setSelectedId(null);
          }
        }}
      >
        <DialogContent className="max-h-[85vh] overflow-y-auto sm:max-w-2xl">
          <DialogHeader>
            <DialogTitle>Submission details</DialogTitle>
            <DialogDescription>
              {selectedId ? (
                <span className="font-mono text-xs">{selectedId}</span>
              ) : (
                "Loading submission"
              )}
            </DialogDescription>
          </DialogHeader>

          {detailLoading ? (
            <div className="space-y-3" aria-busy="true">
              <Skeleton className="h-6 w-40" />
              <Skeleton className="h-40 w-full rounded-lg" />
            </div>
          ) : detailError ? (
            <div role="alert" className="rounded-lg border border-destructive/25 bg-destructive/5 p-4 text-sm text-destructive">
              {detailError}
            </div>
          ) : detail ? (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center gap-2 text-sm">
                <StatusPill status={detail.status} verdict={detail.verdict} />
                {detail.failedTest !== null ? (
                  <span className="text-xs text-muted">Failed test #{detail.failedTest}</span>
                ) : null}
              </div>
              <dl className="grid grid-cols-2 gap-x-4 gap-y-2 rounded-lg bg-mist p-3 text-xs sm:grid-cols-4">
                <div>
                  <dt className="text-muted">Language</dt>
                  <dd className="mt-0.5 font-medium">
                    {detail.language === "cpp" ? "C++17" : "Python 3"}
                  </dd>
                </div>
                <div>
                  <dt className="text-muted">Time</dt>
                  <dd className="mt-0.5 font-medium">{formatMs(detail.timeMs)}</dd>
                </div>
                <div>
                  <dt className="text-muted">Memory</dt>
                  <dd className="mt-0.5 font-medium">{formatMemory(detail.memoryKb)}</dd>
                </div>
                <div>
                  <dt className="text-muted">Submitted</dt>
                  <dd className="mt-0.5 font-medium">{formatUtc(detail.createdAt)}</dd>
                </div>
              </dl>
              {detail.compileLog ? (
                <div>
                  <h3 className="mb-1.5 text-xs font-semibold tracking-wide text-muted uppercase">
                    Compiler output
                  </h3>
                  <pre
                    dir="ltr"
                    className="max-h-48 overflow-auto rounded-lg bg-slate-950 p-3 text-left font-mono text-xs text-slate-100"
                  >
                    {detail.compileLog}
                  </pre>
                </div>
              ) : null}
              <div>
                <h3 className="mb-1.5 text-xs font-semibold tracking-wide text-muted uppercase">
                  Code
                </h3>
                <pre
                  dir="ltr"
                  className="max-h-72 overflow-auto rounded-lg border border-border bg-mist p-3 text-left font-mono text-xs text-ink"
                >
                  {detail.code}
                </pre>
              </div>
            </div>
          ) : null}
        </DialogContent>
      </Dialog>
    </div>
  );
}
