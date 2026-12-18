"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import {
  Check,
  Loader2,
  Lock,
  Minus,
  RefreshCw,
  Trophy,
  X,
} from "lucide-react";
import { apiFetch } from "@/components/contest/api";
import { formatUtc } from "@/components/contest/format";
import { StatusPill } from "@/components/contest/status-pill";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Skeleton } from "@/components/ui/skeleton";
import type {
  ProblemSummary,
  ScoreboardResponse,
  ScoreboardRow,
} from "@/shared/schemas";

type ScoreboardCell = ScoreboardRow["cells"][string];
type ScoreboardBreakdownEntry = ScoreboardCell["breakdown"][number];

interface ProblemsResponse {
  items: ProblemSummary[];
}

interface ScoreboardSelection {
  teamId: string;
  problemId: string;
}

function CellBadge({
  cell,
  label,
  onClick,
}: {
  cell: ScoreboardCell;
  label: string;
  onClick: () => void;
}) {
  const base =
    "inline-flex min-w-11 items-center justify-center gap-1 rounded-md border px-2 py-1 font-mono text-xs font-semibold transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue/50";
  let content;
  let cls;
  let description;

  if (cell.status === "solved") {
    cls = "border-emerald-200 bg-emerald-50 text-emerald-700 hover:bg-emerald-100";
    content = (
      <>
        <Check className="size-3.5" aria-hidden />
        {cell.attempts > 1 ? cell.attempts : null}
      </>
    );
    description = `Solved on ${label} with ${cell.attempts} attempt${cell.attempts === 1 ? "" : "s"}, penalty ${cell.penalty}`;
  } else if (cell.status === "pending") {
    cls = "border-blue-200 bg-blue-50 text-blue-700 hover:bg-blue-100";
    content = <Loader2 className="size-3.5 animate-spin" aria-hidden />;
    description = `Pending submission on ${label}`;
  } else if (cell.status === "frozen") {
    cls = "border-slate-300 bg-slate-100 text-slate-600 hover:bg-slate-200";
    content = (
      <>
        <Lock className="size-3.5" aria-hidden />?
      </>
    );
    description = `Hidden submission on ${label} after the freeze`;
  } else if (cell.status === "attempted") {
    cls = "border-rose-200 bg-rose-50 text-rose-700 hover:bg-rose-100";
    content = (
      <>
        <X className="size-3.5" aria-hidden />
        {cell.attempts > 1 ? cell.attempts : null}
      </>
    );
    description = `${cell.attempts} failed attempt${cell.attempts === 1 ? "" : "s"} on ${label}`;
  } else {
    cls = "border-transparent bg-transparent text-muted hover:border-border hover:bg-mist";
    content = <Minus className="size-3.5" aria-hidden />;
    description = `No submissions on ${label}`;
  }

  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={description}
      title={description}
      className={`${base} ${cls}`}
    >
      {content}
    </button>
  );
}

function BreakdownRow({ entry }: { entry: ScoreboardBreakdownEntry }) {
  if (entry.frozen) {
    return (
      <tr>
        <td className="px-3 py-2 font-mono text-[11px] text-muted">
          {entry.submissionId.slice(0, 8)}
        </td>
        <td className="px-3 py-2">
          <span className="inline-flex items-center gap-1 rounded-full border border-slate-300 bg-slate-100 px-2 py-0.5 text-[11px] font-medium text-slate-600">
            <Lock className="size-3" aria-hidden />
            Hidden until freeze ends
          </span>
        </td>
        <td className="px-3 py-2 text-xs text-muted">{formatUtc(entry.createdAt)}</td>
        <td className="px-3 py-2 text-right text-xs text-muted">—</td>
      </tr>
    );
  }
  return (
    <tr>
      <td className="px-3 py-2 font-mono text-[11px] text-muted">
        {entry.submissionId.slice(0, 8)}
      </td>
      <td className="px-3 py-2">
        <StatusPill status={entry.status} verdict={entry.verdict} />
      </td>
      <td className="px-3 py-2 text-xs text-muted">{formatUtc(entry.createdAt)}</td>
      <td className="px-3 py-2 text-right text-xs font-medium">
        {entry.penalty > 0 ? `+${entry.penalty}` : "0"}
      </td>
    </tr>
  );
}

export default function ScoreboardPage() {
  const [scoreboard, setScoreboard] = useState<ScoreboardResponse | null>(null);
  const [problems, setProblems] = useState<ProblemSummary[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [viewerTeamId, setViewerTeamId] = useState<string | null>(null);
  const [selected, setSelected] = useState<ScoreboardSelection | null>(null);

  const fetchScoreboardData = useCallback(async () => {
    const [scoreboardData, problemsData] = await Promise.all([
      apiFetch<ScoreboardResponse>("/api/scoreboard"),
      apiFetch<ProblemsResponse>("/api/problems").catch(() => ({ items: [] })),
    ]);
    return { scoreboardData, problemsData };
  }, []);

  const load = useCallback(async (silent = false) => {
    try {
      const { scoreboardData, problemsData } = await fetchScoreboardData();
      setScoreboard(scoreboardData);
      setProblems(problemsData.items);
      setError(null);
    } catch (err) {
      if (!silent) {
        setScoreboard(null);
        setError(err instanceof Error ? err.message : "Could not load the scoreboard.");
      }
    }
  }, [fetchScoreboardData]);

  useEffect(() => {
    let active = true;
    fetchScoreboardData()
      .then(({ scoreboardData, problemsData }) => {
        if (!active) return;
        setScoreboard(scoreboardData);
        setProblems(problemsData.items);
        setError(null);
      })
      .catch((err: unknown) => {
        if (!active) return;
        setScoreboard(null);
        setError(err instanceof Error ? err.message : "Could not load the scoreboard.");
      });
    const intervalId = setInterval(() => {
      void fetchScoreboardData()
        .then(({ scoreboardData, problemsData }) => {
          if (!active) return;
          setScoreboard(scoreboardData);
          setProblems(problemsData.items);
          setError(null);
        })
        .catch(() => {
          // Keep the last standings; the next refresh retries.
        });
    }, 5000);
    return () => {
      active = false;
      clearInterval(intervalId);
    };
  }, [fetchScoreboardData]);

  useEffect(() => {
    let active = true;
    apiFetch<{ authenticated: boolean; session?: { teamId?: string } }>("/api/auth/session")
      .then((data) => {
        if (active) setViewerTeamId(data.session?.teamId ?? null);
      })
      .catch(() => {
        // Highlighting the viewer's row is optional.
      });
    return () => {
      active = false;
    };
  }, []);

  const columns = useMemo(() => {
    if (problems.length > 0) {
      return problems.map((problem) => ({
        id: problem.id,
        code: problem.code,
        title: problem.title,
      }));
    }
    const ids = new Set<string>();
    for (const row of scoreboard?.rows ?? []) {
      for (const key of Object.keys(row.cells)) ids.add(key);
    }
    return [...ids].sort().map((id) => ({ id, code: id.slice(0, 4).toUpperCase(), title: id }));
  }, [problems, scoreboard]);

  const selectedRow: ScoreboardRow | undefined = selected
    ? scoreboard?.rows.find((row) => row.teamId === selected.teamId)
    : undefined;
  const selectedCell: ScoreboardCell | undefined =
    selected && selectedRow ? selectedRow.cells[selected.problemId] : undefined;
  const selectedColumn = selected
    ? columns.find((column) => column.id === selected.problemId)
    : undefined;

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
      <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs font-semibold tracking-[0.18em] text-blue uppercase">Contest</p>
          <h1 className="mt-1 text-3xl font-semibold tracking-tight">Scoreboard</h1>
          <p className="mt-1 text-sm text-muted">
            ICPC standings: solved count, then penalty time.
          </p>
        </div>
        <Button variant="outline" size="sm" onClick={() => void load()}>
          <RefreshCw className="size-4" aria-hidden />
          Refresh
        </Button>
      </div>

      {scoreboard?.frozen ? (
        <div
          role="status"
          className="mb-5 flex items-start gap-2 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900"
        >
          <Lock className="mt-0.5 size-4 shrink-0" aria-hidden />
          <p>
            The scoreboard is frozen. Submissions made after the freeze are hidden from other
            teams until the contest ends. Your own team&apos;s results stay visible to you.
          </p>
        </div>
      ) : null}

      {error ? (
        <div role="alert" className="rounded-xl border border-destructive/25 bg-white p-6 text-sm">
          <p className="font-medium text-destructive">Could not load the scoreboard</p>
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
      ) : scoreboard === null ? (
        <div className="space-y-3 rounded-xl border border-border bg-white p-4" aria-busy="true">
          {[0, 1, 2, 3, 4].map((key) => (
            <Skeleton key={key} className="h-12 w-full rounded-lg" />
          ))}
        </div>
      ) : scoreboard.rows.length === 0 ? (
        <div className="rounded-xl border border-dashed border-border bg-white p-10 text-center">
          <Trophy className="mx-auto size-8 text-muted" aria-hidden />
          <h2 className="mt-3 text-lg font-semibold">No standings yet</h2>
          <p className="mt-1 text-sm text-muted">
            The scoreboard will appear when the contest starts and teams have registered.
          </p>
        </div>
      ) : (
        <div className="overflow-hidden rounded-xl border border-border bg-white">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[640px] border-collapse text-sm">
              <thead>
                <tr className="border-b border-border bg-mist/70 text-xs tracking-wide text-muted uppercase">
                  <th scope="col" className="w-16 px-4 py-3 text-left font-semibold">Rank</th>
                  <th scope="col" className="min-w-44 px-4 py-3 text-left font-semibold">Team</th>
                  <th scope="col" className="w-20 px-4 py-3 text-center font-semibold">Solved</th>
                  <th scope="col" className="w-24 px-4 py-3 text-right font-semibold">Penalty</th>
                  {columns.map((column) => (
                    <th
                      key={column.id}
                      scope="col"
                      title={column.title}
                      className="w-20 px-2 py-3 text-center font-mono font-semibold"
                    >
                      {column.code}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {scoreboard.rows.map((row) => {
                  const isViewer = viewerTeamId !== null && row.teamId === viewerTeamId;
                  return (
                    <tr
                      key={row.teamId}
                      className={isViewer ? "bg-blue/[0.045]" : "transition hover:bg-mist/40"}
                    >
                      <td className="px-4 py-3">
                        <span
                          className={
                            row.rank <= 3
                              ? "inline-grid size-7 place-items-center rounded-full bg-brand-gradient text-xs font-semibold text-white"
                              : "inline-grid size-7 place-items-center rounded-full bg-mist text-xs font-semibold text-muted"
                          }
                        >
                          {row.rank}
                        </span>
                      </td>
                      <td className="px-4 py-3 font-medium">
                        <span className="inline-flex items-center gap-2">
                          <span className="truncate">{row.teamName}</span>
                          {isViewer ? (
                            <span className="rounded-full border border-blue/25 bg-blue/10 px-2 py-0.5 text-[10px] font-semibold tracking-wide text-blue uppercase">
                              You
                            </span>
                          ) : null}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-center font-semibold">{row.solved}</td>
                      <td className="px-4 py-3 text-right font-mono text-xs">
                        {row.penalty}
                      </td>
                      {columns.map((column) => {
                        const cell = row.cells[column.id];
                        if (!cell) {
                          return (
                            <td key={column.id} className="px-2 py-2 text-center text-muted">
                              <Minus className="mx-auto size-3.5" aria-hidden />
                            </td>
                          );
                        }
                        return (
                          <td key={column.id} className="px-2 py-2 text-center">
                            <CellBadge
                              cell={cell}
                              label={column.code}
                              onClick={() =>
                                setSelected({ teamId: row.teamId, problemId: column.id })
                              }
                            />
                          </td>
                        );
                      })}
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          <p className="border-t border-border bg-mist/40 px-4 py-2 text-xs text-muted">
            Penalty = minutes from contest start to acceptance + 20 per rejected attempt. Compilation
            errors and system errors are ignored. Select a cell to see its breakdown.
          </p>
        </div>
      )}

      <Dialog
        open={selected !== null && selectedRow !== undefined && selectedCell !== undefined}
        onOpenChange={(open) => {
          if (!open) setSelected(null);
        }}
      >
        <DialogContent className="max-h-[85vh] overflow-y-auto sm:max-w-xl">
          <DialogHeader>
            <DialogTitle>
              {selectedRow?.teamName ?? "Team"}
              {selectedColumn ? ` · ${selectedColumn.code}` : ""}
            </DialogTitle>
            <DialogDescription>
              {selectedColumn?.title ?? "Problem breakdown"}
            </DialogDescription>
          </DialogHeader>
          {selectedCell ? (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center gap-2 text-sm">
                <span className="font-medium capitalize">{selectedCell.status}</span>
                <span className="text-muted">
                  · {selectedCell.attempts} counted attempt
                  {selectedCell.attempts === 1 ? "" : "s"}
                </span>
                {selectedCell.status === "solved" ? (
                  <span className="text-muted">· penalty {selectedCell.penalty}</span>
                ) : null}
              </div>
              {selectedCell.breakdown.length === 0 ? (
                <p className="rounded-lg border border-dashed border-border p-4 text-sm text-muted">
                  No submissions for this team on this problem.
                </p>
              ) : (
                <div className="overflow-x-auto rounded-lg border border-border">
                  <table className="w-full text-left text-sm">
                    <thead className="border-b border-border bg-mist/60 text-xs tracking-wide text-muted uppercase">
                      <tr>
                        <th scope="col" className="px-3 py-2 font-semibold">Submission</th>
                        <th scope="col" className="px-3 py-2 font-semibold">Result</th>
                        <th scope="col" className="px-3 py-2 font-semibold">Submitted</th>
                        <th scope="col" className="px-3 py-2 text-right font-semibold">Penalty</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-border">
                      {selectedCell.breakdown.map((entry) => (
                        <BreakdownRow key={entry.submissionId} entry={entry} />
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          ) : null}
        </DialogContent>
      </Dialog>
    </div>
  );
}
