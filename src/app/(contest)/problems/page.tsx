"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { ArrowRight, Clock, HardDrive, RefreshCw, Terminal } from "lucide-react";
import { apiFetch } from "@/components/contest/api";
import { formatLimitMemory, formatMs } from "@/components/contest/format";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import type { ProblemSummary } from "@/shared/schemas";

interface ProblemsResponse {
  items: ProblemSummary[];
}

export default function ProblemsPage() {
  const [items, setItems] = useState<ProblemSummary[] | null>(null);
  const [error, setError] = useState<string | null>(null);

  const loadItems = useCallback(async () => {
    const data = await apiFetch<ProblemsResponse>("/api/problems");
    return data.items;
  }, []);

  const load = useCallback(async () => {
    try {
      const nextItems = await loadItems();
      setItems(nextItems);
      setError(null);
    } catch (err) {
      setItems(null);
      setError(err instanceof Error ? err.message : "Could not load problems.");
    }
  }, [loadItems]);

  useEffect(() => {
    let active = true;
    loadItems()
      .then((nextItems) => {
        if (!active) return;
        setItems(nextItems);
        setError(null);
      })
      .catch((err: unknown) => {
        if (!active) return;
        setItems(null);
        setError(err instanceof Error ? err.message : "Could not load problems.");
      });
    return () => {
      active = false;
    };
  }, [loadItems]);

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
      <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs font-semibold tracking-[0.18em] text-blue uppercase">Contest</p>
          <h1 className="mt-1 text-3xl font-semibold tracking-tight">Problems</h1>
          <p className="mt-1 text-sm text-muted">
            Choose a problem, write your solution, and submit it for judging.
          </p>
        </div>
        <Button variant="outline" size="sm" onClick={() => void load()}>
          <RefreshCw className="size-4" aria-hidden />
          Refresh
        </Button>
      </div>

      {error ? (
        <div
          role="alert"
          className="rounded-xl border border-destructive/25 bg-white p-6 text-sm"
        >
          <p className="font-medium text-destructive">Could not load problems</p>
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
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3" aria-busy="true">
          {[0, 1, 2, 3, 4, 5].map((key) => (
            <Skeleton key={key} className="h-36 w-full rounded-xl" />
          ))}
        </div>
      ) : items.length === 0 ? (
        <div className="rounded-xl border border-dashed border-border bg-white p-10 text-center">
          <Terminal className="mx-auto size-8 text-muted" aria-hidden />
          <h2 className="mt-3 text-lg font-semibold">No problems yet</h2>
          <p className="mt-1 text-sm text-muted">
            The contest may not have started or problems have not been published.
          </p>
        </div>
      ) : (
        <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {items.map((problem) => (
            <li key={problem.id}>
              <Link
                href={`/problems/${problem.id}`}
                className="group flex h-full flex-col rounded-xl border border-border bg-white p-5 transition hover:-translate-y-0.5 hover:border-blue/40 hover:shadow-lg hover:shadow-navy/5"
              >
                <div className="flex items-center justify-between gap-3">
                  <span className="rounded-lg bg-navy px-2.5 py-1 font-mono text-xs font-semibold text-white">
                    {problem.code}
                  </span>
                  <ArrowRight
                    className="size-4 text-muted transition group-hover:translate-x-0.5 group-hover:text-blue"
                    aria-hidden
                  />
                </div>
                <h2 className="mt-3 text-lg font-semibold tracking-tight">{problem.title}</h2>
                <dl className="mt-auto flex flex-wrap gap-x-4 gap-y-1 pt-4 text-xs text-muted">
                  <div className="flex items-center gap-1">
                    <dt className="sr-only">Time limit</dt>
                    <Clock className="size-3.5" aria-hidden />
                    <dd>{formatMs(problem.timeMs)}</dd>
                  </div>
                  <div className="flex items-center gap-1">
                    <dt className="sr-only">Memory limit</dt>
                    <HardDrive className="size-3.5" aria-hidden />
                    <dd>{formatLimitMemory(problem.memoryKb)}</dd>
                  </div>
                </dl>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
