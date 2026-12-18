import { describe, expect, it } from "vitest";
import { computeScoreboard } from "../../src/server/judge/scoreboard";

const STARTS = "2026-12-18T10:00:00.000Z";
const TEAM_A = "00000000-0000-4000-8000-000000000001";
const TEAM_B = "00000000-0000-4000-8000-000000000002";
const TEAM_C = "00000000-0000-4000-8000-000000000003";
const PROBLEM_1 = "00000000-0000-4000-8000-000000000011";
const PROBLEM_2 = "00000000-0000-4000-8000-000000000012";

function sub(
  id: string,
  teamId: string,
  problemId: string,
  status: "queued" | "compiling" | "running" | "done" | "system_error",
  verdict: "AC" | "WA" | "TLE" | "MLE" | "RTE" | "CE" | null,
  createdAt: string,
) {
  return { id, teamId, problemId, status, verdict, createdAt };
}

const baseTeams = [
  { id: TEAM_A, name: "Alpha" },
  { id: TEAM_B, name: "Beta" },
];
const baseProblems = [{ id: PROBLEM_1 }, { id: PROBLEM_2 }];

function solve(overrides: Partial<Parameters<typeof computeScoreboard>[0]>) {
  return computeScoreboard({
    contest: { startsAt: STARTS, freezeAt: null },
    teams: baseTeams,
    problems: baseProblems,
    submissions: [],
    viewer: { teamId: TEAM_A, role: "contestant" },
    now: "2026-12-18T11:00:00.000Z",
    ...overrides,
  });
}

describe("computeScoreboard", () => {
  it("scores an AC on first try with minutes since start", () => {
    const result = solve({
      submissions: [
        sub("s1", TEAM_A, PROBLEM_1, "done", "AC", "2026-12-18T10:04:00.000Z"),
      ],
    });
    const row = result.rows.find((r) => r.teamId === TEAM_A)!;
    expect(row.solved).toBe(1);
    expect(row.penalty).toBe(4);
    expect(row.cells[PROBLEM_1]).toMatchObject({
      status: "solved",
      attempts: 1,
      penalty: 4,
    });
  });

  it("adds 20 minutes per rejected attempt and ignores CE/system_error", () => {
    const result = solve({
      submissions: [
        sub("s1", TEAM_A, PROBLEM_1, "done", "CE", "2026-12-18T10:01:00.000Z"),
        sub("s2", TEAM_A, PROBLEM_1, "system_error", null, "2026-12-18T10:02:00.000Z"),
        sub("s3", TEAM_A, PROBLEM_1, "done", "WA", "2026-12-18T10:03:00.000Z"),
        sub("s4", TEAM_A, PROBLEM_1, "done", "TLE", "2026-12-18T10:05:00.000Z"),
        sub("s5", TEAM_A, PROBLEM_1, "done", "AC", "2026-12-18T10:10:00.000Z"),
      ],
    });
    const cell = result.rows[0].cells[PROBLEM_1];
    expect(cell.status).toBe("solved");
    expect(cell.attempts).toBe(3);
    expect(cell.penalty).toBe(10 + 20 * 2);
    expect(result.rows[0].penalty).toBe(50);
    expect(cell.breakdown.map((entry) => entry.verdict)).toEqual(["WA", "TLE", "AC"]);
  });

  it("ignores submissions after the first AC", () => {
    const result = solve({
      submissions: [
        sub("s1", TEAM_A, PROBLEM_1, "done", "AC", "2026-12-18T10:05:00.000Z"),
        sub("s2", TEAM_A, PROBLEM_1, "done", "WA", "2026-12-18T10:06:00.000Z"),
      ],
    });
    const row = result.rows[0];
    expect(row.penalty).toBe(5);
    expect(row.cells[PROBLEM_1].breakdown).toHaveLength(1);
  });

  it("shows pending when a submission is still running", () => {
    const result = solve({
      submissions: [sub("s1", TEAM_A, PROBLEM_1, "running", null, "2026-12-18T10:05:00.000Z")],
      now: "2026-12-18T10:05:30.000Z",
    });
    expect(result.rows[0].cells[PROBLEM_1].status).toBe("pending");
    expect(result.rows[0].solved).toBe(0);
  });

  it("hides other teams' submissions at or after freeze_at for contestants", () => {
    const result = solve({
      contest: { startsAt: STARTS, freezeAt: "2026-12-18T10:30:00.000Z" },
      teams: [
        { id: TEAM_A, name: "Alpha" },
        { id: TEAM_B, name: "Beta" },
      ],
      submissions: [
        sub("a1", TEAM_A, PROBLEM_1, "done", "AC", "2026-12-18T10:29:00.000Z"),
        sub("b1", TEAM_B, PROBLEM_1, "done", "AC", "2026-12-18T10:30:00.000Z"),
      ],
      viewer: { teamId: TEAM_A, role: "contestant" },
      now: "2026-12-18T10:40:00.000Z",
    });
    expect(result.frozen).toBe(true);
    const beta = result.rows.find((r) => r.teamId === TEAM_B)!;
    expect(beta.solved).toBe(0);
    expect(beta.cells[PROBLEM_1].status).toBe("frozen");
    expect(beta.cells[PROBLEM_1].breakdown[0]).toMatchObject({
      frozen: true,
      verdict: null,
      status: "queued",
    });
    const alpha = result.rows.find((r) => r.teamId === TEAM_A)!;
    expect(alpha.cells[PROBLEM_1].status).toBe("solved");
  });

  it("keeps a team's own submissions visible after freeze and gives organizers the full view", () => {
    const submissions = [
      sub("b1", TEAM_B, PROBLEM_1, "done", "AC", "2026-12-18T10:35:00.000Z"),
    ];
    const freeze = { startsAt: STARTS, freezeAt: "2026-12-18T10:30:00.000Z" };
    const own = solve({
      contest: freeze,
      submissions,
      viewer: { teamId: TEAM_B, role: "contestant" },
      now: "2026-12-18T10:40:00.000Z",
    });
    expect(own.rows.find((r) => r.teamId === TEAM_B)!.cells[PROBLEM_1].status).toBe("solved");

    const organizer = solve({
      contest: freeze,
      submissions,
      viewer: { teamId: TEAM_C, role: "organizer" },
      now: "2026-12-18T10:40:00.000Z",
    });
    expect(organizer.frozen).toBe(false);
    expect(organizer.rows.find((r) => r.teamId === TEAM_B)!.solved).toBe(1);
  });

  it("sorts by solved desc, penalty asc, last AC asc, then name", () => {
    const result = solve({
      teams: [
        { id: TEAM_A, name: "Alpha" },
        { id: TEAM_B, name: "Beta" },
        { id: TEAM_C, name: "Gamma" },
      ],
      submissions: [
        sub("a1", TEAM_A, PROBLEM_1, "done", "WA", "2026-12-18T10:01:00.000Z"),
        sub("a2", TEAM_A, PROBLEM_1, "done", "AC", "2026-12-18T10:10:00.000Z"),
        sub("b1", TEAM_B, PROBLEM_1, "done", "AC", "2026-12-18T10:10:00.000Z"),
        sub("c1", TEAM_C, PROBLEM_1, "done", "AC", "2026-12-18T10:08:00.000Z"),
        sub("c2", TEAM_C, PROBLEM_2, "done", "AC", "2026-12-18T10:09:00.000Z"),
      ],
    });
    expect(result.rows.map((row) => row.teamName)).toEqual(["Gamma", "Beta", "Alpha"]);
    expect(result.rows.map((row) => row.rank)).toEqual([1, 2, 3]);
  });

  it("excludes organizer teams and validation submissions when passed in", () => {
    const result = solve({
      teams: [
        ...baseTeams,
        { id: TEAM_C, name: "Organizer", role: "organizer" },
      ],
      submissions: [
        {
          ...sub("v1", TEAM_A, PROBLEM_1, "done", "AC", "2026-12-18T10:05:00.000Z"),
          kind: "validation",
        },
      ],
    });
    expect(result.rows.some((row) => row.teamId === TEAM_C)).toBe(false);
    expect(result.rows[0].solved).toBe(0);
  });

  it("fills unsolved cells for every team and problem", () => {
    const result = solve({});
    for (const row of result.rows) {
      expect(Object.keys(row.cells).sort()).toEqual([PROBLEM_1, PROBLEM_2].sort());
      expect(row.cells[PROBLEM_1].status).toBe("unsolved");
    }
  });
});
