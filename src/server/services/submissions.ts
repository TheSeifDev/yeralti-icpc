import { MAX_PENDING_SUBMISSIONS, SUBMISSION_COOLDOWN_MS } from "@/config";
import { getSql } from "@/server/db/client";
import { AppError } from "@/server/errors";
import {
  sourceCodeSchema,
  uuidSchema,
  type ContestantSubmissionDetail,
  type ContestantSubmissionSummary,
  type Language,
  type OrganizerSubmission,
  type Role,
  type Status,
  type SubmissionKind,
  type Verdict,
} from "@/shared/schemas";

export interface CreateSubmissionInput {
  teamId: string;
  problemId: string;
  language: Language;
  code: string;
  idempotencyKey: string;
}

export interface EnqueueValidationInput {
  problemId: string;
  language: Language;
  code: string;
  actorId: string;
}

interface SubmissionSummaryRow {
  id: string;
  problem_id: string;
  language: Language;
  status: Status;
  verdict: Verdict | null;
  failed_test: number | null;
  time_ms: number | null;
  memory_kb: number | null;
  created_at: Date | string;
  judged_at: Date | string | null;
}

interface SubmissionDetailRow extends SubmissionSummaryRow {
  code: string;
  compile_log: string | null;
}

interface OrganizerSubmissionRow extends SubmissionDetailRow {
  team_id: string;
  kind: SubmissionKind;
  attempt: number;
  lease_until: Date | string | null;
}

function toIso(value: Date | string): string {
  return value instanceof Date ? value.toISOString() : new Date(value).toISOString();
}

function toSummary(row: SubmissionSummaryRow): ContestantSubmissionSummary {
  return {
    id: row.id,
    problemId: row.problem_id,
    language: row.language,
    status: row.status,
    verdict: row.verdict,
    failedTest: row.failed_test,
    timeMs: row.time_ms,
    memoryKb: row.memory_kb,
    createdAt: toIso(row.created_at),
    judgedAt: row.judged_at === null ? null : toIso(row.judged_at),
  };
}

function toDetail(row: SubmissionDetailRow): ContestantSubmissionDetail {
  return {
    ...toSummary(row),
    code: row.code,
    compileLog: row.compile_log,
  };
}

function toOrganizer(row: OrganizerSubmissionRow): OrganizerSubmission {
  return {
    ...toDetail(row),
    teamId: row.team_id,
    kind: row.kind,
    attempt: row.attempt,
    leaseUntil: row.lease_until === null ? null : toIso(row.lease_until),
  };
}

function assertTeamId(teamId: string): void {
  if (!uuidSchema.safeParse(teamId).success) {
    throw new AppError("UNAUTHENTICATED", 401, "Authentication required");
  }
}

function assertUuid(value: string, code: string): void {
  if (!uuidSchema.safeParse(value).success) {
    throw new AppError(code, code === "INVALID_ID" ? 400 : 404, "Invalid identifier");
  }
}

export async function createSubmission(
  input: CreateSubmissionInput,
): Promise<{ id: string; status: Status }> {
  assertTeamId(input.teamId);
  const codeCheck = sourceCodeSchema.safeParse(input.code);
  if (!codeCheck.success) {
    throw new AppError(
      "VALIDATION_FAILED",
      400,
      codeCheck.error.issues[0]?.message ?? "Invalid source code",
    );
  }
  const sql = getSql();
  return sql.begin(async (tx) => {
    const teamRows = await tx<{ id: string; role: Role }[]>`
      SELECT id, role FROM teams WHERE id = ${input.teamId} FOR UPDATE
    `;
    const team = teamRows[0];
    if (!team) throw new AppError("UNAUTHENTICATED", 401, "Authentication required");
    if (team.role !== "contestant") {
      throw new AppError("FORBIDDEN", 403, "Forbidden for current role");
    }

    const existing = await tx<{ id: string; status: Status }[]>`
      SELECT id, status FROM submissions
      WHERE team_id = ${input.teamId} AND idempotency_key = ${input.idempotencyKey}
      LIMIT 1
    `;
    if (existing[0]) {
      return { id: existing[0].id, status: existing[0].status };
    }

    const problemRows = await tx<{ published: boolean; running: boolean }[]>`
      SELECT p.published, (c.starts_at <= now() AND now() < c.ends_at) AS running
      FROM problems p
      JOIN contests c ON c.id = p.contest_id
      WHERE p.id = ${input.problemId}
      LIMIT 1
    `;
    const problem = problemRows[0];
    if (!problem || !problem.published) {
      throw new AppError("PROBLEM_NOT_FOUND", 404, "Problem not found");
    }
    if (!problem.running) {
      throw new AppError("CONTEST_NOT_RUNNING", 409, "Contest is not running");
    }

    const pendingRows = await tx<{ count: number }[]>`
      SELECT count(*)::int AS count FROM submissions
      WHERE team_id = ${input.teamId}
        AND status IN ('queued', 'compiling', 'running')
    `;
    if ((pendingRows[0]?.count ?? 0) >= MAX_PENDING_SUBMISSIONS) {
      throw new AppError(
        "TOO_MANY_PENDING",
        409,
        `At most ${MAX_PENDING_SUBMISSIONS} pending submissions are allowed`,
      );
    }

    const lastRows = await tx<{ created_at: Date; now: Date }[]>`
      SELECT created_at, now() AS now FROM submissions
      WHERE team_id = ${input.teamId}
        AND problem_id = ${input.problemId}
        AND kind = 'contest'
      ORDER BY created_at DESC
      LIMIT 1
    `;
    const last = lastRows[0];
    if (last) {
      const ageMs = last.now.getTime() - last.created_at.getTime();
      if (ageMs < SUBMISSION_COOLDOWN_MS) {
        const waitSeconds = Math.ceil((SUBMISSION_COOLDOWN_MS - ageMs) / 1000);
        throw new AppError(
          "COOLDOWN",
          429,
          `Wait ${waitSeconds}s before submitting this problem again`,
        );
      }
    }

    const inserted = await tx<{ id: string; status: Status }[]>`
      INSERT INTO submissions (team_id, problem_id, language, code, kind, idempotency_key)
      VALUES (${input.teamId}, ${input.problemId}, ${input.language}, ${input.code}, 'contest', ${input.idempotencyKey})
      RETURNING id, status
    `;
    return inserted[0];
  });
}

export async function enqueueValidation(input: EnqueueValidationInput): Promise<{ id: string }> {
  assertTeamId(input.actorId);
  const problemIdCheck = uuidSchema.safeParse(input.problemId);
  if (!problemIdCheck.success) throw new AppError("INVALID_ID", 400, "Invalid problem id");
  const codeCheck = sourceCodeSchema.safeParse(input.code);
  if (!codeCheck.success) {
    throw new AppError(
      "VALIDATION_FAILED",
      400,
      codeCheck.error.issues[0]?.message ?? "Invalid source code",
    );
  }
  const sql = getSql();
  return sql.begin(async (tx) => {
    const actorRows = await tx<{ role: Role }[]>`
      SELECT role FROM teams WHERE id = ${input.actorId} LIMIT 1
    `;
    if (!actorRows[0] || actorRows[0].role !== "organizer") {
      throw new AppError("FORBIDDEN", 403, "Forbidden for current role");
    }
    const problemRows = await tx<{ id: string }[]>`
      SELECT id FROM problems WHERE id = ${input.problemId} LIMIT 1
    `;
    if (!problemRows[0]) throw new AppError("PROBLEM_NOT_FOUND", 404, "Problem not found");
    const inserted = await tx<{ id: string }[]>`
      INSERT INTO submissions (team_id, problem_id, language, code, kind)
      VALUES (${input.actorId}, ${input.problemId}, ${input.language}, ${input.code}, 'validation')
      RETURNING id
    `;
    return { id: inserted[0].id };
  });
}

export async function getForOwner(
  submissionId: string,
  teamId: string,
): Promise<ContestantSubmissionDetail> {
  assertUuid(submissionId, "INVALID_ID");
  assertTeamId(teamId);
  const rows = await getSql()<SubmissionDetailRow[]>`
    SELECT id, problem_id, language, status, verdict, failed_test, time_ms, memory_kb,
           created_at, judged_at, code, compile_log
    FROM submissions
    WHERE id = ${submissionId} AND team_id = ${teamId}
    LIMIT 1
  `;
  if (!rows[0]) throw new AppError("SUBMISSION_NOT_FOUND", 404, "Submission not found");
  return toDetail(rows[0]);
}

export async function getForOrganizer(submissionId: string): Promise<OrganizerSubmission> {
  assertUuid(submissionId, "INVALID_ID");
  const rows = await getSql()<OrganizerSubmissionRow[]>`
    SELECT id, problem_id, language, status, verdict, failed_test, time_ms, memory_kb,
           created_at, judged_at, code, compile_log, team_id, kind, attempt, lease_until
    FROM submissions
    WHERE id = ${submissionId}
    LIMIT 1
  `;
  if (!rows[0]) throw new AppError("SUBMISSION_NOT_FOUND", 404, "Submission not found");
  return toOrganizer(rows[0]);
}

export async function listForTeam(teamId: string): Promise<ContestantSubmissionSummary[]> {
  assertTeamId(teamId);
  const rows = await getSql()<SubmissionSummaryRow[]>`
    SELECT id, problem_id, language, status, verdict, failed_test, time_ms, memory_kb,
           created_at, judged_at
    FROM submissions
    WHERE team_id = ${teamId} AND kind = 'contest'
    ORDER BY created_at DESC
    LIMIT 200
  `;
  return rows.map(toSummary);
}

export async function listForOrganizer(): Promise<OrganizerSubmission[]> {
  const rows = await getSql()<OrganizerSubmissionRow[]>`
    SELECT id, problem_id, language, status, verdict, failed_test, time_ms, memory_kb,
           created_at, judged_at, code, compile_log, team_id, kind, attempt, lease_until
    FROM submissions
    ORDER BY created_at DESC
    LIMIT 200
  `;
  return rows.map(toOrganizer);
}

export async function rejudgeSubmission(
  submissionId: string,
  actorId: string,
): Promise<{ id: string; status: Status }> {
  assertUuid(submissionId, "INVALID_ID");
  assertTeamId(actorId);
  const sql = getSql();
  return sql.begin(async (tx) => {
    const actorRows = await tx<{ role: Role }[]>`
      SELECT role FROM teams WHERE id = ${actorId} LIMIT 1
    `;
    if (!actorRows[0] || actorRows[0].role !== "organizer") {
      throw new AppError("FORBIDDEN", 403, "Forbidden for current role");
    }
    const rows = await tx<{ id: string; status: Status; problem_id: string; team_id: string }[]>`
      SELECT id, status, problem_id, team_id FROM submissions
      WHERE id = ${submissionId}
      FOR UPDATE
    `;
    const row = rows[0];
    if (!row) throw new AppError("SUBMISSION_NOT_FOUND", 404, "Submission not found");
    if (row.status === "compiling" || row.status === "running") {
      throw new AppError("SUBMISSION_BUSY", 409, "Submission is still being judged");
    }
    await tx`
      UPDATE submissions
      SET status = 'queued', verdict = NULL, attempt = 0, lease_until = NULL,
          failed_test = NULL, time_ms = NULL, memory_kb = NULL, compile_log = NULL,
          judged_at = NULL
      WHERE id = ${submissionId}
    `;
    await tx`
      INSERT INTO audit_log (actor_id, action, target, meta_json)
      VALUES (${actorId}, 'submission.rejudge', ${submissionId},
              ${JSON.stringify({ problemId: row.problem_id, teamId: row.team_id })}::jsonb)
    `;
    await tx`SELECT pg_notify('submission_changed', ${submissionId})`;
    return { id: submissionId, status: "queued" as const };
  });
}
