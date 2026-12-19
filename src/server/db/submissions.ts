import { and, asc, eq, gt, isNull, lt, or, sql } from "drizzle-orm";
import { getDb } from "./client";
import { submissions, teams } from "./schema";

export async function createSubmission(input: {
  contestId: string;
  teamId: string;
  problemId: string;
  language: string;
  sourceCode: string;
  idempotencyKey: string;
}) {
  const db = getDb();
  return db.transaction(async (tx) => {
    const existing = await tx
      .select()
      .from(submissions)
      .where(and(eq(submissions.teamId, input.teamId), eq(submissions.idempotencyKey, input.idempotencyKey)))
      .limit(1);
    if (existing[0]) return { submission: existing[0], deduplicated: true };

    const inserted = await tx
      .insert(submissions)
      .values({ ...input, status: "queued" })
      .onConflictDoNothing({ target: [submissions.teamId, submissions.idempotencyKey] })
      .returning();
    if (inserted[0]) return { submission: inserted[0], deduplicated: false };

    const raced = await tx
      .select()
      .from(submissions)
      .where(and(eq(submissions.teamId, input.teamId), eq(submissions.idempotencyKey, input.idempotencyKey)))
      .limit(1);
    if (!raced[0]) throw new Error("SUBMISSION_INSERT_FAILED");
    return { submission: raced[0], deduplicated: true };
  });
}

export async function claimNextSubmission(workerId: string, leaseSeconds = 60) {
  if (!workerId.trim()) throw new Error("WORKER_ID_REQUIRED");
  const db = getDb();
  return db.transaction(async (tx) => {
    const rows = await tx.execute(sql`
      SELECT s.id
      FROM submissions s
      JOIN teams t ON t.id = s.team_id
      WHERE s.status = 'queued'
      ORDER BY t.last_served_at NULLS FIRST, s.created_at, s.id
      LIMIT 1
      FOR UPDATE OF s SKIP LOCKED
    `);
    const id = rows[0]?.id as string | undefined;
    if (!id) return null;
    const updated = await tx
      .update(submissions)
      .set({ status: "compiling", leaseOwner: workerId, leaseUntil: sql`now() + (${leaseSeconds} * interval '1 second')`, attempt: sql`${submissions.attempt} + 1` })
      .where(and(eq(submissions.id, id), eq(submissions.status, "queued")))
      .returning();
    return updated[0] ?? null;
  });
}

export async function requeueExpiredLeases() {
  const db = getDb();
  return db
    .update(submissions)
    .set({ status: sql`CASE WHEN ${submissions.attempt} >= 3 THEN 'system_error' ELSE 'queued' END`, leaseOwner: null, leaseUntil: null })
    .where(and(or(eq(submissions.status, "compiling"), eq(submissions.status, "running")), lt(submissions.leaseUntil, sql`now()`)))
    .returning({ id: submissions.id, status: submissions.status });
}
