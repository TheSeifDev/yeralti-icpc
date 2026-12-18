import { LEASE_MS, MAX_ATTEMPTS } from "@/config";
import { getSql } from "@/server/db/client";
import { notifySubmissionChanged } from "@/server/judge/submission-events";
import type { Language, Status, SubmissionKind, Verdict } from "@/shared/schemas";

export interface ClaimedSubmission {
  id: string;
  teamId: string;
  problemId: string;
  language: Language;
  code: string;
  kind: SubmissionKind;
  attempt: number;
}

export interface SubmissionCompletionRef {
  id: string;
  teamId: string;
  problemId: string;
  kind: SubmissionKind;
}

export interface ReaperResult {
  requeued: string[];
  failed: SubmissionCompletionRef[];
}

interface ClaimRow {
  id: string;
  team_id: string;
  problem_id: string;
  language: Language;
  code: string;
  kind: SubmissionKind;
  attempt: number;
}

interface CompletionRow {
  id: string;
  team_id: string;
  problem_id: string;
  kind: SubmissionKind;
}

const LEASE_SECONDS = LEASE_MS / 1000;

export function isLeaseExpired(leaseUntil: Date | string | null, nowMs = Date.now()): boolean {
  if (leaseUntil === null) return false;
  const expiresMs =
    leaseUntil instanceof Date ? leaseUntil.getTime() : new Date(leaseUntil).getTime();
  return Number.isFinite(expiresMs) && expiresMs < nowMs;
}

export function isAttemptExhausted(attempt: number, maxAttempts = MAX_ATTEMPTS): boolean {
  return attempt >= maxAttempts;
}

function toCompletionRef(row: CompletionRow): SubmissionCompletionRef {
  return {
    id: row.id,
    teamId: row.team_id,
    problemId: row.problem_id,
    kind: row.kind,
  };
}

export async function claimNextSubmission(): Promise<ClaimedSubmission | null> {
  const sql = getSql();
  return sql.begin(async (tx) => {
    const next = await tx<{ id: string }[]>`
      SELECT s.id FROM submissions s
      JOIN teams t ON t.id = s.team_id
      WHERE s.status = 'queued'
      ORDER BY t.last_served_at NULLS FIRST, s.created_at, s.id
      LIMIT 1
      FOR UPDATE OF s SKIP LOCKED
    `;
    const selected = next[0];
    if (!selected) return null;

    const updated = await tx<ClaimRow[]>`
      UPDATE submissions
      SET status = 'compiling',
          attempt = attempt + 1,
          lease_until = now() + make_interval(secs => ${LEASE_SECONDS})
      WHERE id = ${selected.id} AND status = 'queued'
      RETURNING id, team_id, problem_id, language, code, kind, attempt
    `;
    const row = updated[0];
    if (!row) return null;
    await tx`UPDATE teams SET last_served_at = now() WHERE id = ${row.team_id}`;
    await notifySubmissionChanged(tx, row.id);
    return {
      id: row.id,
      teamId: row.team_id,
      problemId: row.problem_id,
      language: row.language,
      code: row.code,
      kind: row.kind,
      attempt: row.attempt,
    };
  });
}

export async function heartbeatLease(submissionId: string, attempt: number): Promise<boolean> {
  const rows = await getSql()<{ id: string }[]>`
    UPDATE submissions
    SET lease_until = now() + make_interval(secs => ${LEASE_SECONDS})
    WHERE id = ${submissionId}
      AND attempt = ${attempt}
      AND status IN ('compiling', 'running')
    RETURNING id
  `;
  return rows.length === 1;
}

export async function markRunning(submissionId: string, attempt: number): Promise<boolean> {
  const sql = getSql();
  const rows = await sql<{ id: string }[]>`
    UPDATE submissions
    SET status = 'running',
        lease_until = now() + make_interval(secs => ${LEASE_SECONDS})
    WHERE id = ${submissionId}
      AND attempt = ${attempt}
      AND status = 'compiling'
    RETURNING id
  `;
  if (rows.length !== 1) return false;
  await notifySubmissionChanged(sql, submissionId).catch(() => {});
  return true;
}

export interface CompleteSubmissionInput {
  id: string;
  attempt: number;
  verdict: Verdict;
  failedTest: number | null;
  timeMs: number | null;
  memoryKb: number | null;
  compileLog: string | null;
}

export async function completeSubmission(
  input: CompleteSubmissionInput,
): Promise<SubmissionCompletionRef | null> {
  const sql = getSql();
  const rows = await sql<CompletionRow[]>`
    UPDATE submissions
    SET status = 'done',
        verdict = ${input.verdict},
        failed_test = ${input.failedTest},
        time_ms = ${input.timeMs},
        memory_kb = ${input.memoryKb},
        compile_log = ${input.compileLog},
        judged_at = now(),
        lease_until = NULL
    WHERE id = ${input.id}
      AND attempt = ${input.attempt}
      AND status IN ('compiling', 'running')
    RETURNING id, team_id, problem_id, kind
  `;
  const row = rows[0];
  if (!row) return null;
  await notifySubmissionChanged(sql, input.id).catch(() => {});
  return toCompletionRef(row);
}

export async function markSystemError(
  submissionId: string,
  attempt: number,
): Promise<SubmissionCompletionRef | null> {
  const sql = getSql();
  const rows = await sql<CompletionRow[]>`
    UPDATE submissions
    SET status = 'system_error',
        verdict = NULL,
        failed_test = NULL,
        time_ms = NULL,
        memory_kb = NULL,
        compile_log = NULL,
        judged_at = now(),
        lease_until = NULL
    WHERE id = ${submissionId}
      AND attempt = ${attempt}
      AND status IN ('compiling', 'running')
    RETURNING id, team_id, problem_id, kind
  `;
  const row = rows[0];
  if (!row) return null;
  await notifySubmissionChanged(sql, submissionId).catch(() => {});
  return toCompletionRef(row);
}

export async function reapExpiredLeases(): Promise<ReaperResult> {
  const sql = getSql();
  return sql.begin(async (tx) => {
    const requeuedRows = await tx<{ id: string }[]>`
      UPDATE submissions
      SET status = 'queued', lease_until = NULL
      WHERE status IN ('compiling', 'running')
        AND lease_until IS NOT NULL
        AND lease_until < now()
        AND attempt < ${MAX_ATTEMPTS}
      RETURNING id
    `;
    const failedRows = await tx<CompletionRow[]>`
      UPDATE submissions
      SET status = 'system_error',
          verdict = NULL,
          failed_test = NULL,
          time_ms = NULL,
          memory_kb = NULL,
          compile_log = NULL,
          judged_at = now(),
          lease_until = NULL
      WHERE status IN ('compiling', 'running')
        AND lease_until IS NOT NULL
        AND lease_until < now()
        AND attempt >= ${MAX_ATTEMPTS}
      RETURNING id, team_id, problem_id, kind
    `;
    for (const row of requeuedRows) {
      await notifySubmissionChanged(tx, row.id);
    }
    for (const row of failedRows) {
      await notifySubmissionChanged(tx, row.id);
    }
    return {
      requeued: requeuedRows.map((row) => row.id),
      failed: failedRows.map(toCompletionRef),
    };
  });
}

export async function recordValidationResult(
  problemId: string,
  testsVersion: number,
  passed: boolean,
): Promise<void> {
  const sql = getSql();
  if (passed) {
    await sql`
      UPDATE problems
      SET validation_status = 'passed', validated_version = ${testsVersion}
      WHERE id = ${problemId} AND tests_version = ${testsVersion}
    `;
  } else {
    await sql`
      UPDATE problems
      SET validation_status = 'failed', validated_version = NULL
      WHERE id = ${problemId} AND tests_version = ${testsVersion}
    `;
  }
}

export async function touchWorkerHeartbeat(
  workerId: string,
  currentSubmissionId: string | null,
): Promise<void> {
  await getSql()`
    INSERT INTO worker_heartbeats (id, last_heartbeat_at, current_submission_id)
    VALUES (${workerId}, now(), ${currentSubmissionId})
    ON CONFLICT (id) DO UPDATE
    SET last_heartbeat_at = EXCLUDED.last_heartbeat_at,
        current_submission_id = EXCLUDED.current_submission_id
  `;
}

export async function getQueueStatus(): Promise<{
  queueLength: number;
  oldestWaitSeconds: number | null;
}> {
  const rows = await getSql()<{ queue_length: number; oldest_wait_seconds: number | null }[]>`
    SELECT count(*)::int AS queue_length,
           CASE WHEN count(*) = 0 THEN NULL
                ELSE floor(extract(epoch FROM (now() - min(created_at))))::int
           END AS oldest_wait_seconds
    FROM submissions
    WHERE status = 'queued'
  `;
  return {
    queueLength: rows[0]?.queue_length ?? 0,
    oldestWaitSeconds: rows[0]?.oldest_wait_seconds ?? null,
  };
}
