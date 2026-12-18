import type {
  Role,
  ScoreboardResponse,
  ScoreboardRow,
  Status,
  SubmissionKind,
  Verdict,
} from "@/shared/schemas";

type ScoreboardCell = ScoreboardRow["cells"][string];

export interface ScoreboardInput {
  contest: {
    startsAt: Date | string;
    freezeAt: Date | string | null;
  };
  teams: Array<{ id: string; name: string; role?: Role }>;
  problems: Array<{ id: string }>;
  submissions: Array<{
    id: string;
    teamId: string;
    problemId: string;
    status: Status;
    verdict: Verdict | null;
    createdAt: Date | string;
    kind?: SubmissionKind;
  }>;
  viewer: { teamId: string; role: Role };
  now?: Date | string;
}

const REJECTED = new Set<Verdict>(["WA", "TLE", "MLE", "RTE"]);
const PENDING = new Set<Status>(["queued", "compiling", "running"]);
const MINUTE_MS = 60_000;
const REJECTED_PENALTY = 20;

function toMs(value: Date | string): number {
  return value instanceof Date ? value.getTime() : new Date(value).getTime();
}

function toIso(value: Date | string): string {
  return value instanceof Date ? value.toISOString() : new Date(value).toISOString();
}

function emptyCell(): ScoreboardCell {
  return { status: "unsolved", attempts: 0, penalty: 0, acceptedAt: null, breakdown: [] };
}

function buildCell(
  submissions: ScoreboardInput["submissions"],
  startsAtMs: number,
  freezeAtMs: number | null,
  hideFrozen: boolean,
): ScoreboardCell {
  const cell = emptyCell();
  let rejected = 0;
  let hasPending = false;
  let hasFrozen = false;
  let solvedAtMs: number | null = null;

  for (const submission of submissions) {
    if (submission.kind !== undefined && submission.kind !== "contest") continue;
    const createdAtMs = toMs(submission.createdAt);
    const frozen =
      hideFrozen && freezeAtMs !== null && createdAtMs >= freezeAtMs;
    if (frozen) {
      hasFrozen = true;
      cell.breakdown.push({
        submissionId: submission.id,
        status: "queued",
        verdict: null,
        createdAt: toIso(submission.createdAt),
        penalty: 0,
        frozen: true,
      });
      continue;
    }
    if (submission.status === "system_error") continue;
    if (submission.verdict === "CE") continue;
    if (PENDING.has(submission.status)) {
      cell.attempts += 1;
      hasPending = true;
      cell.breakdown.push({
        submissionId: submission.id,
        status: submission.status,
        verdict: null,
        createdAt: toIso(submission.createdAt),
        penalty: 0,
        frozen: false,
      });
      break;
    }
    if (submission.verdict !== null && REJECTED.has(submission.verdict)) {
      cell.attempts += 1;
      rejected += 1;
      cell.breakdown.push({
        submissionId: submission.id,
        status: submission.status,
        verdict: submission.verdict,
        createdAt: toIso(submission.createdAt),
        penalty: REJECTED_PENALTY,
        frozen: false,
      });
      continue;
    }
    if (submission.verdict === "AC") {
      cell.attempts += 1;
      cell.breakdown.push({
        submissionId: submission.id,
        status: submission.status,
        verdict: "AC",
        createdAt: toIso(submission.createdAt),
        penalty: 0,
        frozen: false,
      });
      solvedAtMs = createdAtMs;
      break;
    }
  }

  if (solvedAtMs !== null) {
    cell.status = "solved";
    cell.acceptedAt = new Date(solvedAtMs).toISOString();
    cell.penalty =
      Math.max(0, Math.floor((solvedAtMs - startsAtMs) / MINUTE_MS)) +
      REJECTED_PENALTY * rejected;
  } else if (hasPending) {
    cell.status = "pending";
  } else if (hasFrozen) {
    cell.status = "frozen";
  } else if (cell.attempts > 0) {
    cell.status = "attempted";
  } else {
    cell.status = "unsolved";
  }
  return cell;
}

export function computeScoreboard(input: ScoreboardInput): ScoreboardResponse {
  const nowMs = input.now === undefined ? Date.now() : toMs(input.now);
  const startsAtMs = toMs(input.contest.startsAt);
  const freezeAtMs = input.contest.freezeAt === null ? null : toMs(input.contest.freezeAt);
  const freezeActive = freezeAtMs !== null && nowMs >= freezeAtMs;
  const viewerIsContestant = input.viewer.role === "contestant";
  const frozen = freezeActive && viewerIsContestant;
  const contestants = input.teams.filter(
    (team) => team.role === undefined || team.role === "contestant",
  );

  const byTeamProblem = new Map<string, ScoreboardInput["submissions"]>();
  for (const submission of input.submissions) {
    const key = `${submission.teamId}:${submission.problemId}`;
    const list = byTeamProblem.get(key);
    if (list) {
      list.push(submission);
    } else {
      byTeamProblem.set(key, [submission]);
    }
  }
  for (const list of byTeamProblem.values()) {
    list.sort((a, b) => {
      const diff = toMs(a.createdAt) - toMs(b.createdAt);
      return diff !== 0 ? diff : a.id.localeCompare(b.id);
    });
  }

  const rows: ScoreboardRow[] = contestants.map((team) => {
    const cells: Record<string, ScoreboardCell> = {};
    let solved = 0;
    let penalty = 0;
    let lastAcceptedAt: string | null = null;
    for (const problem of input.problems) {
      const submissions = byTeamProblem.get(`${team.id}:${problem.id}`) ?? [];
      const hideFrozen = freezeActive && viewerIsContestant && team.id !== input.viewer.teamId;
      const cell = submissions.length
        ? buildCell(submissions, startsAtMs, freezeAtMs, hideFrozen)
        : emptyCell();
      cells[problem.id] = cell;
      if (cell.status === "solved") {
        solved += 1;
        penalty += cell.penalty;
        if (
          cell.acceptedAt !== null &&
          (lastAcceptedAt === null || cell.acceptedAt > lastAcceptedAt)
        ) {
          lastAcceptedAt = cell.acceptedAt;
        }
      }
    }
    return {
      teamId: team.id,
      teamName: team.name,
      rank: 0,
      solved,
      penalty,
      lastAcceptedAt,
      cells,
    };
  });

  rows.sort((a, b) => {
    if (a.solved !== b.solved) return b.solved - a.solved;
    if (a.penalty !== b.penalty) return a.penalty - b.penalty;
    if (a.lastAcceptedAt !== b.lastAcceptedAt) {
      if (a.lastAcceptedAt === null) return 1;
      if (b.lastAcceptedAt === null) return -1;
      return a.lastAcceptedAt < b.lastAcceptedAt ? -1 : 1;
    }
    return a.teamName.localeCompare(b.teamName);
  });

  rows.forEach((row, index) => {
    row.rank = index + 1;
  });

  return { frozen, rows };
}
