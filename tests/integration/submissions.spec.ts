import { randomUUID } from "node:crypto";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { getSql, closeDb } from "../../src/server/db/client";
import { AppError } from "../../src/server/errors";
import {
  createSubmission,
  enqueueValidation,
  getForOwner,
  listForOrganizer,
  listForTeam,
  rejudgeSubmission,
} from "../../src/server/services/submissions";

const hasDatabase = Boolean(process.env.DATABASE_URL);

describe.skipIf(!hasDatabase)("submission service with Postgres", () => {
  const suffix = randomUUID().slice(0, 8);
  let contestId = "";
  let problemId = "";
  let teamA = "";
  let teamB = "";
  let organizerId = "";

  beforeAll(async () => {
    const sql = getSql();
    const contests = await sql<{ id: string }[]>`
      INSERT INTO contests (name, starts_at, ends_at)
      VALUES (${`test-contest-${suffix}`}, now() - interval '1 hour', now() + interval '1 hour')
      RETURNING id
    `;
    contestId = contests[0].id;

    const teams = await sql<{ id: string; username: string }[]>`
      INSERT INTO teams (username, name, password_hash, role)
      VALUES
        (${`a-${suffix}`}, 'Team A', 'not-a-real-hash', 'contestant'),
        (${`b-${suffix}`}, 'Team B', 'not-a-real-hash', 'contestant'),
        (${`org-${suffix}`}, 'Organizer', 'not-a-real-hash', 'organizer')
      RETURNING id, username
    `;
    teamA = teams.find((team) => team.username === `a-${suffix}`)?.id ?? "";
    teamB = teams.find((team) => team.username === `b-${suffix}`)?.id ?? "";
    organizerId = teams.find((team) => team.username === `org-${suffix}`)?.id ?? "";

    const problems = await sql<{ id: string }[]>`
      INSERT INTO problems (
        contest_id, code, title, statement_md, time_ms, memory_kb, output_kb,
        tests_version, published, validation_status, validated_version
      )
      VALUES (
        ${contestId}, ${`T${suffix.slice(0, 4)}`}, 'Test problem', 'Statement',
        1000, 65536, 64, 1, true, 'passed', 1
      )
      RETURNING id
    `;
    problemId = problems[0].id;
  });

  afterAll(async () => {
    if (contestId) {
      const sql = getSql();
      if (teamA || teamB || organizerId) {
        await sql`
          DELETE FROM audit_log
          WHERE actor_id IN (${teamA || organizerId}, ${teamB || organizerId}, ${organizerId || teamA})
        `;
        await sql`
          DELETE FROM submissions
          WHERE team_id IN (${teamA || organizerId}, ${teamB || organizerId}, ${organizerId || teamA})
        `;
      }
      await sql`DELETE FROM contests WHERE id = ${contestId}`;
      if (teamA || teamB || organizerId) {
        await sql`
          DELETE FROM teams
          WHERE id IN (${teamA || organizerId}, ${teamB || organizerId}, ${organizerId || teamA})
        `;
      }
    }
    await closeDb();
  });

  it("enforces idempotency, pending limit, cooldown, ownership, and validation visibility", async () => {
    const base = {
      teamId: teamA,
      problemId,
      language: "cpp" as const,
      code: "int main() { return 0; }",
    };

    const first = await createSubmission({ ...base, idempotencyKey: `k1-${suffix}` });
    expect(first.status).toBe("queued");
    const duplicate = await createSubmission({ ...base, idempotencyKey: `k1-${suffix}` });
    expect(duplicate.id).toBe(first.id);

    const second = await createSubmission({ ...base, idempotencyKey: `k2-${suffix}` });
    expect(second.id).not.toBe(first.id);

    const pendingError = await createSubmission({ ...base, idempotencyKey: `k3-${suffix}` }).catch(
      (error: unknown) => error,
    );
    expect(pendingError).toBeInstanceOf(AppError);
    expect((pendingError as AppError).code).toBe("TOO_MANY_PENDING");
    expect((pendingError as AppError).status).toBe(409);

    const own = await getForOwner(first.id, teamA);
    expect(own.code).toContain("int main");
    const foreignError = await getForOwner(first.id, teamB).catch((error: unknown) => error);
    expect(foreignError).toBeInstanceOf(AppError);
    expect((foreignError as AppError).status).toBe(404);

    const sql = getSql();
    await sql`
      UPDATE submissions
      SET status = 'done', verdict = 'AC', attempt = 1, judged_at = now()
      WHERE team_id = ${teamA} AND problem_id = ${problemId}
    `;

    const otherTeam = await createSubmission({
      ...base,
      teamId: teamB,
      idempotencyKey: `kb1-${suffix}`,
    });
    expect(otherTeam.status).toBe("queued");

    const cooldownError = await createSubmission({ ...base, idempotencyKey: `k4-${suffix}` }).catch(
      (error: unknown) => error,
    );
    expect(cooldownError).toBeInstanceOf(AppError);
    expect((cooldownError as AppError).code).toBe("COOLDOWN");
    expect((cooldownError as AppError).status).toBe(429);

    await sql`
      UPDATE submissions
      SET created_at = now() - interval '20 seconds'
      WHERE team_id = ${teamA} AND problem_id = ${problemId}
    `;
    const afterCooldown = await createSubmission({ ...base, idempotencyKey: `k5-${suffix}` });
    expect(afterCooldown.status).toBe("queued");

    const validation = await enqueueValidation({
      problemId,
      language: "cpp",
      code: "int main() { return 1; }",
      actorId: organizerId,
    });
    expect(validation.id).toBeTruthy();

    const teamItems = await listForTeam(teamA);
    expect(teamItems.some((item) => item.id === validation.id)).toBe(false);
    const organizerItems = await listForOrganizer();
    expect(organizerItems.some((item) => item.id === validation.id)).toBe(true);

    const rejudged = await rejudgeSubmission(first.id, organizerId);
    expect(rejudged).toEqual({ id: first.id, status: "queued" });
    const detail = await getForOwner(first.id, teamA);
    expect(detail.status).toBe("queued");
    expect(detail.verdict).toBeNull();
    const audits = await sql<{ action: string }[]>`
      SELECT action FROM audit_log WHERE actor_id = ${organizerId} AND target = ${first.id}
    `;
    expect(audits.some((row) => row.action === "submission.rejudge")).toBe(true);
  });
});
