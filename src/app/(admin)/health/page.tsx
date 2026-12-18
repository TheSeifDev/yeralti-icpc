"use client";

import { useCallback, useEffect, useState } from "react";
import { Activity, Clock, ListOrdered, RefreshCw, Server, Timer } from "lucide-react";
import { apiFetch } from "@/components/contest/api";
import { formatSeconds, formatUtc } from "@/components/contest/format";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import type { AdminHealthResponse } from "@/shared/schemas";

const STATUS_STYLES: Record<AdminHealthResponse["status"], string> = {
  ok: "border-emerald-200 bg-emerald-50 text-emerald-700",
  degraded: "border-amber-200 bg-amber-50 text-amber-800",
  down: "border-rose-200 bg-rose-50 text-rose-700",
};

export default function HealthPage() {
  const [health, setHealth] = useState<AdminHealthResponse | null>(null);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    try {
      const data = await apiFetch<AdminHealthResponse>("/api/admin/health");
      setHealth(data);
      setError(null);
    } catch (err) {
      setHealth(null);
      setError(err instanceof Error ? err.message : "Could not load health status.");
    }
  }, []);

  useEffect(() => {
    let active = true;
    apiFetch<AdminHealthResponse>("/api/admin/health")
      .then((data) => {
        if (!active) return;
        setHealth(data);
        setError(null);
      })
      .catch((err: unknown) => {
        if (!active) return;
        setHealth(null);
        setError(err instanceof Error ? err.message : "Could not load health status.");
      });
    const intervalId = setInterval(() => {
      void apiFetch<AdminHealthResponse>("/api/admin/health")
        .then((data) => {
          if (active) setHealth(data);
        })
        .catch(() => {
          // Keep the last reading; manual refresh reports errors.
        });
    }, 5000);
    return () => {
      active = false;
      clearInterval(intervalId);
    };
  }, []);

  return (
    <div className="mx-auto max-w-4xl px-4 py-8 sm:px-6">
      <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs font-semibold tracking-[0.18em] text-blue uppercase">Admin</p>
          <h1 className="mt-1 text-3xl font-semibold tracking-tight">System health</h1>
          <p className="mt-1 text-sm text-muted">
            Judge queue length and worker heartbeat, refreshed every five seconds.
          </p>
        </div>
        <Button variant="outline" size="sm" onClick={() => void load()}>
          <RefreshCw className="size-4" aria-hidden />
          Refresh
        </Button>
      </div>

      {error ? (
        <div role="alert" className="rounded-xl border border-destructive/25 bg-white p-6 text-sm">
          <p className="font-medium text-destructive">Could not load health status</p>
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
      ) : health === null ? (
        <div className="grid gap-4 sm:grid-cols-2" aria-busy="true">
          {[0, 1, 2, 3].map((key) => (
            <Skeleton key={key} className="h-28 w-full rounded-xl" />
          ))}
        </div>
      ) : (
        <>
          <div
            className={`mb-5 flex items-center gap-3 rounded-xl border px-4 py-3 text-sm ${STATUS_STYLES[health.status]}`}
          >
            <Activity className="size-5 shrink-0" aria-hidden />
            <div>
              <p className="font-semibold">
                Status: <span className="uppercase">{health.status}</span>
              </p>
              <p className="text-xs opacity-80">
                {health.status === "ok"
                  ? "Worker is reporting and the queue is moving."
                  : health.status === "degraded"
                    ? "Worker heartbeat is missing or the queue is slow."
                    : "Worker heartbeat is missing while submissions are waiting."}
              </p>
            </div>
          </div>

          <dl className="grid gap-4 sm:grid-cols-2">
            <div className="rounded-xl border border-border bg-white p-5">
              <dt className="flex items-center gap-2 text-xs font-semibold tracking-wide text-muted uppercase">
                <ListOrdered className="size-4" aria-hidden />
                Queue length
              </dt>
              <dd className="mt-2 text-3xl font-semibold tracking-tight">{health.queueLength}</dd>
              <p className="mt-1 text-xs text-muted">Submissions waiting to be claimed</p>
            </div>
            <div className="rounded-xl border border-border bg-white p-5">
              <dt className="flex items-center gap-2 text-xs font-semibold tracking-wide text-muted uppercase">
                <Clock className="size-4" aria-hidden />
                Oldest wait
              </dt>
              <dd className="mt-2 text-3xl font-semibold tracking-tight">
                {health.oldestWaitSeconds === null
                  ? "—"
                  : formatSeconds(health.oldestWaitSeconds)}
              </dd>
              <p className="mt-1 text-xs text-muted">Age of the oldest queued submission</p>
            </div>
            <div className="rounded-xl border border-border bg-white p-5 sm:col-span-2">
              <dt className="flex items-center gap-2 text-xs font-semibold tracking-wide text-muted uppercase">
                <Server className="size-4" aria-hidden />
                Worker heartbeat
              </dt>
              <dd className="mt-2 font-mono text-sm">{formatUtc(health.workerHeartbeatAt)}</dd>
              <p className="mt-1 flex items-center gap-1.5 text-xs text-muted">
                <Timer className="size-3.5" aria-hidden />
                A heartbeat older than 20 seconds is considered stale.
              </p>
            </div>
          </dl>
        </>
      )}
    </div>
  );
}
