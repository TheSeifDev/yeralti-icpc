"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import ReactMarkdown from "react-markdown";
import rehypeSanitize from "rehype-sanitize";
import { ArrowLeft, CheckCircle2, Clock, HardDrive, Send } from "lucide-react";
import { ApiError, apiFetch } from "@/components/contest/api";
import { CodeEditor } from "@/components/contest/code-editor";
import { formatLimitMemory, formatMs } from "@/components/contest/format";
import { StatusPill } from "@/components/contest/status-pill";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { MAX_CODE_BYTES } from "@/config";
import type {
  ContestantProblemDetail,
  Language,
  Status,
} from "@/shared/schemas";

const FALLBACK_CODE: Record<Language, string> = {
  cpp: `#include <bits/stdc++.h>
using namespace std;

int main() {
    ios::sync_with_stdio(false);
    cin.tie(nullptr);


    return 0;
}
`,
  python: `import sys


def main():
    data = sys.stdin.read().split()


if __name__ == "__main__":
    main()
`,
};

const LANGUAGE_LABELS: Record<Language, string> = {
  cpp: "C++17",
  python: "Python 3",
};

function initialCodeByLanguage(problem: ContestantProblemDetail): Record<Language, string> {
  const next: Record<Language, string> = {
    cpp: FALLBACK_CODE.cpp,
    python: FALLBACK_CODE.python,
  };
  for (const template of problem.templates) {
    next[template.language] = template.code;
  }
  return next;
}

function submissionErrorMessage(err: unknown): string {
  if (err instanceof ApiError) {
    switch (err.code) {
      case "TOO_MANY_PENDING":
        return "You already have two pending submissions. Wait for one to finish before submitting again.";
      case "COOLDOWN":
        return "Please wait 15 seconds between submissions on the same problem.";
      case "CONTEST_NOT_RUNNING":
        return "The contest is not running right now.";
      case "UNAUTHENTICATED":
        return "Sign in to submit a solution.";
      case "CODE_TOO_LARGE":
        return "Your code is too large.";
      case "EMPTY_SOURCE_CODE":
        return "Write some code before submitting.";
      default:
        return err.message;
    }
  }
  return "Could not submit your solution. Try again.";
}

export function ProblemDetailClient() {
  const params = useParams<{ id: string }>();
  const problemId = params.id;
  const [problem, setProblem] = useState<ContestantProblemDetail | null>(null);
  const [loadError, setLoadError] = useState<{ id: string; message: string } | null>(null);
  const error = loadError?.id === problemId ? loadError.message : null;
  const requestSeq = useRef(0);
  const [language, setLanguage] = useState<Language>("cpp");
  const [codeByLanguage, setCodeByLanguage] = useState<Record<Language, string>>({
    cpp: FALLBACK_CODE.cpp,
    python: FALLBACK_CODE.python,
  });
  const [idempotencyKey, setIdempotencyKey] = useState(() => crypto.randomUUID());
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [submitted, setSubmitted] = useState<{ id: string; status: Status } | null>(null);

  const fetchProblem = useCallback(async () => {
    const data = await apiFetch<{ problem: ContestantProblemDetail }>(
      `/api/problems/${encodeURIComponent(problemId)}`,
    );
    return data.problem;
  }, [problemId]);

  const applyProblem = useCallback((fetched: ContestantProblemDetail) => {
    setProblem(fetched);
    setLoadError(null);
    setCodeByLanguage(initialCodeByLanguage(fetched));
    const preferred: Language = fetched.templates.some((t) => t.language === "cpp")
      ? "cpp"
      : fetched.templates[0]?.language ?? "cpp";
    setLanguage(preferred);
  }, []);

  const load = useCallback(async () => {
    const seq = ++requestSeq.current;
    try {
      const fetched = await fetchProblem();
      if (seq !== requestSeq.current) return;
      applyProblem(fetched);
    } catch (err) {
      if (seq !== requestSeq.current) return;
      setLoadError({
        id: problemId,
        message: err instanceof Error ? err.message : "Could not load the problem.",
      });
    }
  }, [fetchProblem, applyProblem, problemId]);

  useEffect(() => {
    const seq = ++requestSeq.current;
    let active = true;
    fetchProblem()
      .then((fetched) => {
        if (!active || seq !== requestSeq.current) return;
        applyProblem(fetched);
      })
      .catch((err: unknown) => {
        if (!active || seq !== requestSeq.current) return;
        setLoadError({
          id: problemId,
          message: err instanceof Error ? err.message : "Could not load the problem.",
        });
      });
    return () => {
      active = false;
    };
  }, [fetchProblem, applyProblem, problemId]);

  const code = codeByLanguage[language];
  const codeBytes = useMemo(() => new TextEncoder().encode(code).length, [code]);
  const canSubmit = !submitting && code.trim().length > 0 && codeBytes <= MAX_CODE_BYTES;

  async function handleSubmit() {
    if (!problem || !canSubmit) return;
    setSubmitting(true);
    setSubmitError(null);
    setSubmitted(null);
    try {
      const data = await apiFetch<{ id: string; status: Status }>("/api/submissions", {
        method: "POST",
        body: JSON.stringify({
          problemId: problem.id,
          language,
          code,
          idempotencyKey,
        }),
      });
      setSubmitted(data);
      setIdempotencyKey(crypto.randomUUID());
    } catch (err) {
      setSubmitError(submissionErrorMessage(err));
    } finally {
      setSubmitting(false);
    }
  }

  if (error) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-8 sm:px-6">
        <Link
          href="/problems"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-muted transition hover:text-blue"
        >
          <ArrowLeft className="size-4" aria-hidden />
          All problems
        </Link>
        <div role="alert" className="mt-6 rounded-xl border border-destructive/25 bg-white p-6 text-sm">
          <p className="font-medium text-destructive">Could not load this problem</p>
          <p className="mt-1 text-muted">{error}</p>
          <Button
            className="mt-4"
            size="sm"
            onClick={() => {
              setLoadError(null);
              void load();
            }}
          >
            Try again
          </Button>
        </div>
      </div>
    );
  }

  if (!problem || problem.id !== problemId) {
    return (
      <div className="mx-auto max-w-6xl space-y-6 px-4 py-8 sm:px-6" aria-busy="true">
        <Skeleton className="h-6 w-28" />
        <Skeleton className="h-10 w-2/3 max-w-md" />
        <div className="grid gap-6 lg:grid-cols-2">
          <Skeleton className="h-96 w-full rounded-xl" />
          <Skeleton className="h-96 w-full rounded-xl" />
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
      <Link
        href="/problems"
        className="inline-flex items-center gap-1.5 text-sm font-medium text-muted transition hover:text-blue"
      >
        <ArrowLeft className="size-4" aria-hidden />
        All problems
      </Link>

      <div className="mt-4 flex flex-wrap items-start justify-between gap-4">
        <div className="min-w-0">
          <div className="flex items-center gap-3">
            <span className="rounded-lg bg-navy px-2.5 py-1 font-mono text-xs font-semibold text-white">
              {problem.code}
            </span>
            <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">{problem.title}</h1>
          </div>
          <dl className="mt-3 flex flex-wrap gap-x-5 gap-y-1 text-sm text-muted">
            <div className="flex items-center gap-1.5">
              <dt className="flex items-center gap-1">
                <Clock className="size-4" aria-hidden />
                Time
              </dt>
              <dd className="font-medium text-ink">{formatMs(problem.timeMs)}</dd>
            </div>
            <div className="flex items-center gap-1.5">
              <dt className="flex items-center gap-1">
                <HardDrive className="size-4" aria-hidden />
                Memory
              </dt>
              <dd className="font-medium text-ink">{formatLimitMemory(problem.memoryKb)}</dd>
            </div>
            <div className="flex items-center gap-1.5">
              <dt>Output</dt>
              <dd className="font-medium text-ink">{problem.outputKb} KB</dd>
            </div>
          </dl>
        </div>
      </div>

      <div className="mt-6 grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.05fr)]">
        <section
          aria-label="Problem statement"
          className="rounded-xl border border-border bg-white p-5 sm:p-6"
        >
          <h2 className="mb-4 text-sm font-semibold tracking-wide text-muted uppercase">
            Statement
          </h2>
          {problem.statementMd.trim().length > 0 ? (
            <div
              dir="auto"
              className="space-y-4 text-[15px] leading-7 [&_a]:font-medium [&_a]:text-blue [&_a]:underline [&_blockquote]:border-l-2 [&_blockquote]:border-border [&_blockquote]:pl-3 [&_blockquote]:text-muted [&_code]:rounded [&_code]:bg-slate-100 [&_code]:px-1 [&_code]:py-0.5 [&_code]:font-mono [&_code]:text-[13px] [&_h1]:text-2xl [&_h1]:font-semibold [&_h2]:text-xl [&_h2]:font-semibold [&_h3]:text-lg [&_h3]:font-semibold [&_hr]:border-border [&_li]:ml-5 [&_li]:list-disc [&_li]:pl-1 [&_ol]:ml-5 [&_ol]:list-decimal [&_p]:text-ink/85 [&_pre]:overflow-x-auto [&_pre]:rounded-lg [&_pre]:bg-slate-950 [&_pre]:p-4 [&_pre]:text-left [&_pre]:text-slate-100 [&_pre]:[direction:ltr] [&_pre_code]:bg-transparent [&_pre_code]:p-0 [&_pre_code]:text-slate-100 [&_table]:w-full [&_table]:border-collapse [&_td]:border [&_td]:border-border [&_td]:px-2 [&_td]:py-1 [&_th]:border [&_th]:border-border [&_th]:bg-mist [&_th]:px-2 [&_th]:py-1 [&_th]:text-left [&_ul]:space-y-1"
            >
              <ReactMarkdown skipHtml rehypePlugins={[rehypeSanitize]}>
                {problem.statementMd}
              </ReactMarkdown>
            </div>
          ) : (
            <p className="text-sm text-muted">No statement has been provided for this problem.</p>
          )}
        </section>

        <section aria-label="Submit solution" className="space-y-4">
          <div className="rounded-xl border border-border bg-white p-5 sm:p-6">
            <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
              <h2 className="text-sm font-semibold tracking-wide text-muted uppercase">
                Your solution
              </h2>
              <div className="flex rounded-lg border border-border bg-mist p-1" role="group" aria-label="Language">
                {(Object.keys(LANGUAGE_LABELS) as Language[]).map((value) => (
                  <button
                    key={value}
                    type="button"
                    aria-pressed={language === value}
                    onClick={() => {
                      setLanguage(value);
                      setSubmitError(null);
                    }}
                    className={
                      language === value
                        ? "rounded-md bg-white px-3 py-1.5 text-xs font-semibold text-ink shadow-sm"
                        : "rounded-md px-3 py-1.5 text-xs font-medium text-muted transition hover:text-ink"
                    }
                  >
                    {LANGUAGE_LABELS[value]}
                  </button>
                ))}
              </div>
            </div>

            <CodeEditor
              value={code}
              language={language}
              onChange={(value) =>
                setCodeByLanguage((previous) => ({ ...previous, [language]: value }))
              }
            />

            <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
              <p
                className={
                  codeBytes > MAX_CODE_BYTES
                    ? "text-xs font-medium text-destructive"
                    : "text-xs text-muted"
                }
              >
                {codeBytes.toLocaleString("en-US")} / {MAX_CODE_BYTES.toLocaleString("en-US")} bytes
              </p>
              <Button onClick={() => void handleSubmit()} disabled={!canSubmit}>
                <Send className="size-4" aria-hidden />
                {submitting ? "Submitting…" : "Submit solution"}
              </Button>
            </div>

            {submitError ? (
              <div
                role="alert"
                className="mt-4 rounded-lg border border-destructive/25 bg-destructive/5 px-4 py-3 text-sm text-destructive"
              >
                {submitError}
              </div>
            ) : null}

            {submitted ? (
              <div
                role="status"
                className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800"
              >
                <span className="flex items-center gap-2">
                  <CheckCircle2 className="size-4" aria-hidden />
                  Queued as submission{" "}
                  <span className="font-mono text-xs">{submitted.id.slice(0, 8)}</span>
                  <StatusPill status={submitted.status} verdict={null} />
                </span>
                <Link href="/submissions" className="font-semibold underline underline-offset-2">
                  Track it
                </Link>
              </div>
            ) : null}
          </div>
        </section>
      </div>
    </div>
  );
}
