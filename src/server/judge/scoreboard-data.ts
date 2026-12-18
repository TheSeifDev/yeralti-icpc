import { getSql } from "@/server/db/client";
import type {
  Role,
  ScoreboardResponse,
  Session,
  Status,
  SubmissionKind,
  Verdict,
} from "@/shared/schemas";
import { computeScoreboard } from "./scoreboard";

type Timestamp = Date | string;

interface ContestRecord {
  id: string;
  starts_at: Timestamp;
  freeze_at: Timestamp | null;
}

interface TeamRecord {
  id: string;
  name: string;
  role: Role;
}

interface ProblemRecord {
  id: string;
}

interface SubmissionRecord {
  id: string;
  team_id: string;
  problem_id: string;
  status: Status;
  verdict: Verdict | null;
  created_at: Timestamp;
  kind: SubmissionKind;
}

function iso(value: Timestamp): string {
  return value instanceof Date ? value.toISOString() : new Date(value).toISOString();
}

export async function getScoreboard(
  viewer: Pick<Session, "teamId" | "role">,
): Promise<ScoreboardResponse> {
  const sql = getSql();
  const contests = await sql<ContestRecord[]>`
    SELECT id, starts_at, freeze_at
    FROM contests
    WHERE starts_at <= now()
    ORDER BY starts_at DESC, id DESC
    LIMIT 1
  `;
  const contest = contests[0];
  if (!contest) return { frozen: false, rows: [] };

  const [teams, problems, submissions] = await Promise.all([
    sql<TeamRecord[]>`
      SELECT id, name, role
      FROM teams
      WHERE role = 'contestant'
      ORDER BY name ASC, id ASC
    `,
    sql<ProblemRecord[]>`
      SELECT id
      FROM problems
      WHERE contest_id = ${contest.id} AND published = true
      ORDER BY code ASC, id ASC
    `,
    sql<SubmissionRecord[]>`
      SELECT s.id, s.team_id, s.problem_id, s.status, s.verdict, s.created_at, s.kind
      FROM submissions s
      JOIN problems p ON p.id = s.problem_id
      WHERE p.contest_id = ${contest.id}
        AND p.published = true
        AND s.kind = 'contest'
      ORDER BY s.created_at ASC, s.id ASC
    `,
  ]);

  return computeScoreboard({
    contest: {
      startsAt: iso(contest.starts_at),
      freezeAt: contest.freeze_at === null ? null : iso(contest.freeze_at),
    },
    teams: teams.map((team) => ({ id: team.id, name: team.name, role: team.role })),
    problems: problems.map((problem) => ({ id: problem.id })),
    submissions: submissions.map((submission) => ({
      id: submission.id,
      teamId: submission.team_id,
      problemId: submission.problem_id,
      status: submission.status,
      verdict: submission.verdict,
      createdAt: iso(submission.created_at),
      kind: submission.kind,
    })),
    viewer: { teamId: viewer.teamId, role: viewer.role },
    now: new Date().toISOString(),
  });
}
