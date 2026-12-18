import { describe, expect, it } from "vitest";
import { MAX_CODE_BYTES } from "../../src/config";
import {
  alertDecisionRequestSchema,
  contestantProblemDetailSchema,
  createSubmissionRequestSchema,
  errorEnvelopeSchema,
  languageSchema,
  organizerProblemSchema,
  roleSchema,
  scoreboardRowSchema,
  sourceCodeSchema,
  statusSchema,
  uploadTestsRequestSchema,
  verdictSchema,
} from "../../src/shared/schemas";

const TEAM_ID = "00000000-0000-4000-8000-000000000001";
const PROBLEM_ID = "00000000-0000-4000-8000-000000000002";
const SUBMISSION_ID = "00000000-0000-4000-8000-000000000003";

const validSubmission = {
  problemId: PROBLEM_ID,
  language: "cpp",
  code: "int main(){return 0;}",
  idempotencyKey: "key-1",
};

describe("enum contracts", () => {
  it("exposes only the supported values", () => {
    expect(languageSchema.options).toEqual(["cpp", "python"]);
    expect(verdictSchema.options).toEqual(["AC", "WA", "TLE", "MLE", "RTE", "CE"]);
    expect(statusSchema.options).toEqual([
      "queued",
      "compiling",
      "running",
      "done",
      "system_error",
    ]);
    expect(roleSchema.options).toEqual(["contestant", "organizer"]);
  });
});

describe("createSubmissionRequestSchema", () => {
  it("accepts a valid submission", () => {
    expect(createSubmissionRequestSchema.safeParse(validSubmission).success).toBe(true);
  });

  it("rejects unsupported languages", () => {
    const result = createSubmissionRequestSchema.safeParse({
      ...validSubmission,
      language: "java",
    });
    expect(result.success).toBe(false);
  });

  it("rejects empty source code", () => {
    const result = createSubmissionRequestSchema.safeParse({ ...validSubmission, code: "   \n" });
    expect(result.success).toBe(false);
  });

  it("rejects a missing idempotency key", () => {
    const { idempotencyKey: _omitted, ...rest } = validSubmission;
    void _omitted;
    expect(createSubmissionRequestSchema.safeParse(rest).success).toBe(false);
  });

  it("rejects unexpected extra fields", () => {
    const result = createSubmissionRequestSchema.safeParse({
      ...validSubmission,
      verdict: "AC",
    });
    expect(result.success).toBe(false);
  });
});

describe("sourceCodeSchema byte limit", () => {
  it("accepts code at exactly MAX_CODE_BYTES", () => {
    expect(sourceCodeSchema.safeParse("a".repeat(MAX_CODE_BYTES)).success).toBe(true);
  });

  it("rejects code above MAX_CODE_BYTES even when chars are fewer due to UTF-8", () => {
    // "é" is 2 UTF-8 bytes, so half the char count plus one overflows the byte limit.
    const code = "é".repeat(MAX_CODE_BYTES / 2 + 1);
    expect(code.length).toBeLessThan(MAX_CODE_BYTES);
    expect(sourceCodeSchema.safeParse(code).success).toBe(false);
  });
});

describe("problem DTO separation", () => {
  const base = {
    id: PROBLEM_ID,
    code: "A",
    title: "Sum",
    timeMs: 2000,
    memoryKb: 262144,
    outputKb: 64,
  };

  it("contestant detail requires statement and templates", () => {
    expect(
      contestantProblemDetailSchema.safeParse({
        ...base,
        statementMd: "# Sum",
        templates: [{ language: "cpp", code: "" }],
      }).success,
    ).toBe(true);
    expect(contestantProblemDetailSchema.safeParse(base).success).toBe(false);
  });

  it("organizer problem requires validation fields", () => {
    const organizer = {
      ...base,
      contestId: TEAM_ID,
      statementMd: "# Sum",
      testsVersion: 1,
      published: false,
      validationStatus: "pending",
      validatedVersion: null,
    };
    expect(organizerProblemSchema.safeParse(organizer).success).toBe(true);
    expect(
      organizerProblemSchema.safeParse({ ...organizer, validationStatus: "unknown" }).success,
    ).toBe(false);
  });
});

describe("response and request schemas", () => {
  it("validates the standard error envelope", () => {
    expect(
      errorEnvelopeSchema.safeParse({ error: { code: "COOLDOWN", message: "Wait 15s" } }).success,
    ).toBe(true);
    expect(errorEnvelopeSchema.safeParse({ error: "COOLDOWN" }).success).toBe(false);
  });

  it("validates scoreboard rows with cells", () => {
    const row = {
      teamId: TEAM_ID,
      teamName: "Team Alpha",
      rank: 1,
      solved: 1,
      penalty: 20,
      lastAcceptedAt: "2026-12-18T10:00:00.000Z",
      cells: {
        [PROBLEM_ID]: {
          status: "solved",
          attempts: 1,
          penalty: 4,
          acceptedAt: "2026-12-18T10:00:00.000Z",
          breakdown: [
            {
              submissionId: SUBMISSION_ID,
              status: "done",
              verdict: "AC",
              createdAt: "2026-12-18T10:00:00.000Z",
              penalty: 4,
              frozen: false,
            },
          ],
        },
      },
    };
    expect(scoreboardRowSchema.safeParse(row).success).toBe(true);
  });

  it("validates alert decision actions", () => {
    expect(
      alertDecisionRequestSchema.safeParse({ action: "request_explanation", note: "Check" })
        .success,
    ).toBe(true);
    expect(alertDecisionRequestSchema.safeParse({ action: "cheated" }).success).toBe(false);
  });

  it("validates archive uploads as non-empty files", () => {
    expect(uploadTestsRequestSchema.safeParse({ archive: new File(["zip"], "1.zip") }).success).toBe(
      true,
    );
    expect(uploadTestsRequestSchema.safeParse({ archive: new File([], "1.zip") }).success).toBe(
      false,
    );
  });
});
