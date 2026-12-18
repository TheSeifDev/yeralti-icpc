import { z } from "zod";
import { MAX_CODE_BYTES } from "@/config";

export const languageSchema = z.enum(["cpp", "python"]);
export type Language = z.infer<typeof languageSchema>;

export const verdictSchema = z.enum(["AC", "WA", "TLE", "MLE", "RTE", "CE"]);
export type Verdict = z.infer<typeof verdictSchema>;

export const statusSchema = z.enum(["queued", "compiling", "running", "done", "system_error"]);
export type Status = z.infer<typeof statusSchema>;

export const roleSchema = z.enum(["contestant", "organizer"]);
export type Role = z.infer<typeof roleSchema>;

export const submissionKindSchema = z.enum(["contest", "validation"]);
export type SubmissionKind = z.infer<typeof submissionKindSchema>;

export const validationStatusSchema = z.enum(["pending", "passed", "failed"]);
export type ValidationStatus = z.infer<typeof validationStatusSchema>;

export const alertStatusSchema = z.enum([
  "open",
  "explanation_requested",
  "confirmed",
  "rejected",
]);
export type AlertStatus = z.infer<typeof alertStatusSchema>;

export const alertActionSchema = z.enum(["request_explanation", "confirm", "reject"]);
export type AlertAction = z.infer<typeof alertActionSchema>;

export const uuidSchema = z.uuid();
export const isoDateTimeSchema = z.iso.datetime({ offset: true });

export const sourceCodeSchema = z
  .string()
  .min(1, "EMPTY_SOURCE_CODE")
  .refine((code) => code.trim().length > 0, "EMPTY_SOURCE_CODE")
  .refine(
    (code) => new TextEncoder().encode(code).length <= MAX_CODE_BYTES,
    "CODE_TOO_LARGE",
  );

export const errorEnvelopeSchema = z.object({
  error: z.object({
    code: z.string(),
    message: z.string(),
  }),
});
export type ErrorEnvelope = z.infer<typeof errorEnvelopeSchema>;

// Auth

export const loginRequestSchema = z
  .object({
    username: z.string().trim().min(1).max(64),
    password: z.string().min(1).max(256),
  })
  .strict();

export const sessionSchema = z.object({
  teamId: uuidSchema,
  role: roleSchema,
});
export type Session = z.infer<typeof sessionSchema>;

export const loginResponseSchema = z.object({
  team: z.object({
    id: uuidSchema,
    username: z.string(),
    name: z.string(),
    role: roleSchema,
  }),
});

export const logoutResponseSchema = z.object({ ok: z.literal(true) });

// Contests

export const createContestRequestSchema = z
  .object({
    name: z.string().trim().min(1).max(120),
    startsAt: isoDateTimeSchema,
    endsAt: isoDateTimeSchema,
    freezeAt: isoDateTimeSchema.nullable().optional(),
  })
  .strict()
  .refine((data) => new Date(data.endsAt) > new Date(data.startsAt), {
    path: ["endsAt"],
    message: "ENDS_BEFORE_START",
  });

export const contestSchema = z.object({
  id: uuidSchema,
  name: z.string(),
  startsAt: isoDateTimeSchema,
  endsAt: isoDateTimeSchema,
  freezeAt: isoDateTimeSchema.nullable(),
});
export type Contest = z.infer<typeof contestSchema>;

export const createContestResponseSchema = z.object({ contest: contestSchema });

// Problems

export const problemSummarySchema = z.object({
  id: uuidSchema,
  code: z.string(),
  title: z.string(),
  timeMs: z.number().int().positive(),
  memoryKb: z.number().int().positive(),
  outputKb: z.number().int().positive(),
});
export type ProblemSummary = z.infer<typeof problemSummarySchema>;

export const problemTemplateSchema = z.object({
  language: languageSchema,
  code: z.string(),
});

export const contestantProblemDetailSchema = problemSummarySchema.extend({
  statementMd: z.string(),
  templates: z.array(problemTemplateSchema),
});
export type ContestantProblemDetail = z.infer<typeof contestantProblemDetailSchema>;

export const organizerProblemSchema = problemSummarySchema.extend({
  contestId: uuidSchema,
  statementMd: z.string(),
  testsVersion: z.number().int().nonnegative(),
  published: z.boolean(),
  validationStatus: validationStatusSchema,
  validatedVersion: z.number().int().nonnegative().nullable(),
});
export type OrganizerProblem = z.infer<typeof organizerProblemSchema>;

export const listProblemsResponseSchema = z.object({
  items: z.array(problemSummarySchema),
});

export const problemDetailResponseSchema = z.object({
  problem: contestantProblemDetailSchema,
});

export const listOrganizerProblemsResponseSchema = z.object({
  items: z.array(organizerProblemSchema),
});

export const organizerProblemResponseSchema = z.object({
  problem: organizerProblemSchema,
});

export const upsertProblemRequestSchema = z
  .object({
    contestId: uuidSchema,
    code: z.string().trim().min(1).max(16).regex(/^[A-Za-z0-9_-]+$/, "INVALID_PROBLEM_CODE"),
    title: z.string().trim().min(1).max(200),
    statementMd: z.string().max(200_000),
    timeMs: z.number().int().min(100).max(15_000),
    memoryKb: z.number().int().min(32_768).max(2_097_152),
    outputKb: z.number().int().min(1).max(65_536),
  })
  .strict();

const MAX_ARCHIVE_BYTES = 50 * 1024 * 1024;
const MAX_CSV_BYTES = 5 * 1024 * 1024;

export const uploadTestsRequestSchema = z.object({
  archive: z
    .instanceof(File)
    .refine((file) => file.size > 0 && file.size <= MAX_ARCHIVE_BYTES, "INVALID_ARCHIVE"),
});

export const uploadTestsResponseSchema = z.object({
  testsVersion: z.number().int().positive(),
  testCount: z.number().int().nonnegative(),
});

export const validateProblemRequestSchema = z
  .object({
    language: languageSchema,
    code: sourceCodeSchema,
  })
  .strict();

export const validateProblemResponseSchema = z.object({
  id: uuidSchema,
  status: statusSchema,
});

export const publishProblemResponseSchema = z.object({
  problem: organizerProblemSchema,
});

export const rejudgeSubmissionResponseSchema = z.object({
  id: uuidSchema,
  status: statusSchema,
});

// Teams

export const importTeamsRequestSchema = z.object({
  file: z
    .instanceof(File)
    .refine((file) => file.size > 0 && file.size <= MAX_CSV_BYTES, "INVALID_CSV_FILE"),
});

export const importedTeamCredentialSchema = z.object({
  username: z.string(),
  name: z.string(),
  password: z.string(),
});
export type ImportedTeamCredential = z.infer<typeof importedTeamCredentialSchema>;

export const importTeamsResponseSchema = z.object({
  imported: z.array(importedTeamCredentialSchema),
});

// Submissions

export const createSubmissionRequestSchema = z
  .object({
    problemId: uuidSchema,
    language: languageSchema,
    code: sourceCodeSchema,
    idempotencyKey: z.string().trim().min(1).max(128),
  })
  .strict();
export type CreateSubmissionRequest = z.infer<typeof createSubmissionRequestSchema>;

export const createSubmissionResponseSchema = z.object({
  id: uuidSchema,
  status: statusSchema,
});

export const contestantSubmissionSummarySchema = z.object({
  id: uuidSchema,
  problemId: uuidSchema,
  language: languageSchema,
  status: statusSchema,
  verdict: verdictSchema.nullable(),
  failedTest: z.number().int().nonnegative().nullable(),
  timeMs: z.number().int().nonnegative().nullable(),
  memoryKb: z.number().int().nonnegative().nullable(),
  createdAt: isoDateTimeSchema,
  judgedAt: isoDateTimeSchema.nullable(),
});
export type ContestantSubmissionSummary = z.infer<typeof contestantSubmissionSummarySchema>;

export const contestantSubmissionDetailSchema = contestantSubmissionSummarySchema.extend({
  code: z.string(),
  compileLog: z.string().nullable(),
});
export type ContestantSubmissionDetail = z.infer<typeof contestantSubmissionDetailSchema>;

export const organizerSubmissionSchema = contestantSubmissionDetailSchema.extend({
  teamId: uuidSchema,
  kind: submissionKindSchema,
  attempt: z.number().int().nonnegative(),
  leaseUntil: isoDateTimeSchema.nullable(),
});
export type OrganizerSubmission = z.infer<typeof organizerSubmissionSchema>;

export const listContestantSubmissionsResponseSchema = z.object({
  items: z.array(contestantSubmissionSummarySchema),
});

export const contestantSubmissionResponseSchema = z.object({
  submission: contestantSubmissionDetailSchema,
});

export const listOrganizerSubmissionsResponseSchema = z.object({
  items: z.array(organizerSubmissionSchema),
});

export const organizerSubmissionResponseSchema = z.object({
  submission: organizerSubmissionSchema,
});

export const submissionStreamEventSchema = z.object({
  id: uuidSchema,
  status: statusSchema,
  verdict: verdictSchema.nullable(),
});
export type SubmissionStreamEvent = z.infer<typeof submissionStreamEventSchema>;

// Scoreboard

export const scoreboardCellStatusSchema = z.enum([
  "solved",
  "attempted",
  "pending",
  "frozen",
  "unsolved",
]);

export const scoreboardBreakdownEntrySchema = z.object({
  submissionId: uuidSchema,
  status: statusSchema,
  verdict: verdictSchema.nullable(),
  createdAt: isoDateTimeSchema,
  penalty: z.number().int().nonnegative(),
  frozen: z.boolean(),
});

export const scoreboardCellSchema = z.object({
  status: scoreboardCellStatusSchema,
  attempts: z.number().int().nonnegative(),
  penalty: z.number().int().nonnegative(),
  acceptedAt: isoDateTimeSchema.nullable(),
  breakdown: z.array(scoreboardBreakdownEntrySchema),
});

export const scoreboardRowSchema = z.object({
  teamId: uuidSchema,
  teamName: z.string(),
  rank: z.number().int().positive(),
  solved: z.number().int().nonnegative(),
  penalty: z.number().int().nonnegative(),
  lastAcceptedAt: isoDateTimeSchema.nullable(),
  cells: z.record(uuidSchema, scoreboardCellSchema),
});
export type ScoreboardRow = z.infer<typeof scoreboardRowSchema>;

export const scoreboardResponseSchema = z.object({
  frozen: z.boolean(),
  rows: z.array(scoreboardRowSchema),
});
export type ScoreboardResponse = z.infer<typeof scoreboardResponseSchema>;

// Similarity alerts (organizer-only)

export const similarityMatchSchema = z.object({
  a: z.object({
    startLine: z.number().int().positive(),
    endLine: z.number().int().positive(),
  }),
  b: z.object({
    startLine: z.number().int().positive(),
    endLine: z.number().int().positive(),
  }),
});
export type SimilarityMatch = z.infer<typeof similarityMatchSchema>;

export const organizerAlertSchema = z.object({
  id: uuidSchema,
  problemId: uuidSchema,
  subA: uuidSchema,
  subB: uuidSchema,
  score: z.number().min(0).max(1),
  matches: z.array(similarityMatchSchema),
  reason: z.string(),
  status: alertStatusSchema,
  explanationRequestedAt: isoDateTimeSchema.nullable(),
  teamReply: z.string().nullable(),
  decidedBy: uuidSchema.nullable(),
  decidedAt: isoDateTimeSchema.nullable(),
});
export type OrganizerAlert = z.infer<typeof organizerAlertSchema>;

export const listAlertsResponseSchema = z.object({
  items: z.array(organizerAlertSchema),
});

export const alertDecisionRequestSchema = z
  .object({
    action: alertActionSchema,
    note: z.string().trim().max(2000).optional(),
  })
  .strict();

export const alertDecisionResponseSchema = z.object({ alert: organizerAlertSchema });

export const alertReplyRequestSchema = z
  .object({
    reply: z.string().trim().min(1).max(10_000),
  })
  .strict();

export const alertReplyResponseSchema = z.object({
  id: uuidSchema,
  status: alertStatusSchema,
});

// Admin health

export const adminHealthResponseSchema = z.object({
  status: z.enum(["ok", "degraded", "down"]),
  queueLength: z.number().int().nonnegative(),
  oldestWaitSeconds: z.number().int().nonnegative().nullable(),
  workerHeartbeatAt: isoDateTimeSchema.nullable(),
});
export type AdminHealthResponse = z.infer<typeof adminHealthResponseSchema>;
