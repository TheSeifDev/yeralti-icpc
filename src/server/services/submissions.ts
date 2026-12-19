import { randomUUID } from "node:crypto";
import { AppError } from "@/server/errors";
import type { SupportedLanguage, SubmissionJob, Verdict } from "@/shared/contracts";

export interface StoredSubmission extends SubmissionJob {
  sourceCode: string;
  status: Verdict;
  idempotencyKey: string;
}

const submissions = new Map<string, StoredSubmission>();
const byIdempotency = new Map<string, string>();

export async function enqueueValidation(a: {
  contestId: string;
  problemId: string;
  problemCode: string;
  teamId: string;
  language: SupportedLanguage;
  code: string;
  actorId: string;
  idempotencyKey?: string;
  timeLimitMs?: number;
  memoryLimitMb?: number;
}): Promise<{ id: string; job: StoredSubmission; deduplicated: boolean }> {
  if (!a.code.trim()) throw new AppError("EMPTY_SOURCE_CODE", 400);
  if (!a.actorId.trim()) throw new AppError("UNAUTHENTICATED", 401);
  const key = `${a.teamId}:${a.idempotencyKey ?? `${a.problemId}:${a.code}`}`;
  const existingId = byIdempotency.get(key);
  if (existingId) {
    const existing = submissions.get(existingId);
    if (existing) return { id: existing.id, job: existing, deduplicated: true };
  }

  const id = `sub_${randomUUID()}`;
  const job: StoredSubmission = {
    id,
    contestId: a.contestId,
    problemCode: a.problemCode,
    teamId: a.teamId,
    language: a.language,
    timeLimitMs: a.timeLimitMs ?? 2000,
    memoryLimitMb: a.memoryLimitMb ?? 256,
    createdAtIso: new Date().toISOString(),
    sourceCode: a.code,
    status: "PENDING",
    idempotencyKey: key,
  };
  submissions.set(id, job);
  byIdempotency.set(key, id);
  return { id, job, deduplicated: false };
}

export function listSubmissions(teamId?: string): StoredSubmission[] {
  return [...submissions.values()].filter((item) => !teamId || item.teamId === teamId);
}

export function getSubmission(id: string): StoredSubmission | undefined {
  return submissions.get(id);
}

export function updateSubmissionVerdict(id: string, verdict: Verdict): boolean {
  const item = submissions.get(id);
  if (!item) return false;
  item.status = verdict;
  return true;
}

export function resetSubmissionStoreForTests(): void {
  submissions.clear();
  byIdempotency.clear();
}
