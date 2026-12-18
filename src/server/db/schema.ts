import {
  boolean,
  doublePrecision,
  index,
  integer,
  jsonb,
  pgEnum,
  pgTable,
  primaryKey,
  text,
  timestamp,
  unique,
  uuid,
} from "drizzle-orm/pg-core";
import type { SimilarityMatch } from "@/shared/schemas";

export const roleEnum = pgEnum("role", ["contestant", "organizer"]);
export const languageEnum = pgEnum("language", ["cpp", "python"]);
export const submissionStatusEnum = pgEnum("submission_status", [
  "queued",
  "compiling",
  "running",
  "done",
  "system_error",
]);
export const verdictEnum = pgEnum("verdict", ["AC", "WA", "TLE", "MLE", "RTE", "CE"]);
export const submissionKindEnum = pgEnum("submission_kind", ["contest", "validation"]);
export const validationStatusEnum = pgEnum("validation_status", ["pending", "passed", "failed"]);
export const alertStatusEnum = pgEnum("alert_status", [
  "open",
  "explanation_requested",
  "confirmed",
  "rejected",
]);

export const contests = pgTable("contests", {
  id: uuid("id").primaryKey().defaultRandom(),
  name: text("name").notNull(),
  startsAt: timestamp("starts_at", { withTimezone: true }).notNull(),
  endsAt: timestamp("ends_at", { withTimezone: true }).notNull(),
  freezeAt: timestamp("freeze_at", { withTimezone: true }),
});

export const problems = pgTable(
  "problems",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    contestId: uuid("contest_id")
      .notNull()
      .references(() => contests.id, { onDelete: "cascade" }),
    code: text("code").notNull(),
    title: text("title").notNull(),
    statementMd: text("statement_md").notNull(),
    timeMs: integer("time_ms").notNull(),
    memoryKb: integer("memory_kb").notNull(),
    outputKb: integer("output_kb").notNull(),
    testsVersion: integer("tests_version").notNull().default(0),
    published: boolean("published").notNull().default(false),
    validationStatus: validationStatusEnum("validation_status").notNull().default("pending"),
    validatedVersion: integer("validated_version"),
  },
  (table) => [unique("problems_contest_id_code_unique").on(table.contestId, table.code)],
);

export const testCases = pgTable(
  "test_cases",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    problemId: uuid("problem_id")
      .notNull()
      .references(() => problems.id, { onDelete: "cascade" }),
    version: integer("version").notNull(),
    ord: integer("ord").notNull(),
    inputPath: text("input_path").notNull(),
    outputPath: text("output_path").notNull(),
  },
  (table) => [
    unique("test_cases_problem_version_ord_unique").on(
      table.problemId,
      table.version,
      table.ord,
    ),
  ],
);

export const templates = pgTable(
  "templates",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    problemId: uuid("problem_id")
      .notNull()
      .references(() => problems.id, { onDelete: "cascade" }),
    language: languageEnum("language").notNull(),
    code: text("code").notNull(),
  },
  (table) => [unique("templates_problem_language_unique").on(table.problemId, table.language)],
);

export const teams = pgTable("teams", {
  id: uuid("id").primaryKey().defaultRandom(),
  username: text("username").notNull().unique(),
  name: text("name").notNull(),
  passwordHash: text("password_hash").notNull(),
  role: roleEnum("role").notNull().default("contestant"),
  lastServedAt: timestamp("last_served_at", { withTimezone: true }),
});

export const sessions = pgTable("sessions", {
  tokenHash: text("token_hash").primaryKey(),
  teamId: uuid("team_id")
    .notNull()
    .references(() => teams.id, { onDelete: "cascade" }),
  expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
});

export const submissions = pgTable(
  "submissions",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    teamId: uuid("team_id")
      .notNull()
      .references(() => teams.id),
    problemId: uuid("problem_id")
      .notNull()
      .references(() => problems.id),
    language: languageEnum("language").notNull(),
    code: text("code").notNull(),
    status: submissionStatusEnum("status").notNull().default("queued"),
    verdict: verdictEnum("verdict"),
    kind: submissionKindEnum("kind").notNull().default("contest"),
    attempt: integer("attempt").notNull().default(0),
    leaseUntil: timestamp("lease_until", { withTimezone: true }),
    failedTest: integer("failed_test"),
    timeMs: integer("time_ms"),
    memoryKb: integer("memory_kb"),
    compileLog: text("compile_log"),
    idempotencyKey: text("idempotency_key"),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    judgedAt: timestamp("judged_at", { withTimezone: true }),
  },
  (table) => [
    unique("submissions_team_id_idempotency_key_unique").on(
      table.teamId,
      table.idempotencyKey,
    ),
    index("submissions_status_created_at_idx").on(table.status, table.createdAt),
    index("submissions_team_id_problem_id_created_at_idx").on(
      table.teamId,
      table.problemId,
      table.createdAt,
    ),
  ],
);

export const alerts = pgTable(
  "alerts",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    problemId: uuid("problem_id")
      .notNull()
      .references(() => problems.id),
    subA: uuid("sub_a")
      .notNull()
      .references(() => submissions.id),
    subB: uuid("sub_b")
      .notNull()
      .references(() => submissions.id),
    score: doublePrecision("score").notNull(),
    matchesJson: jsonb("matches_json").$type<SimilarityMatch[]>().notNull(),
    reason: text("reason").notNull(),
    status: alertStatusEnum("status").notNull().default("open"),
    explanationRequestedAt: timestamp("explanation_requested_at", { withTimezone: true }),
    teamReply: text("team_reply"),
    decidedBy: uuid("decided_by").references(() => teams.id),
    decidedAt: timestamp("decided_at", { withTimezone: true }),
  },
  (table) => [unique("alerts_sub_a_sub_b_unique").on(table.subA, table.subB)],
);

export const auditLog = pgTable("audit_log", {
  id: uuid("id").primaryKey().defaultRandom(),
  actorId: uuid("actor_id")
    .notNull()
    .references(() => teams.id),
  action: text("action").notNull(),
  target: text("target").notNull(),
  metaJson: jsonb("meta_json").$type<Record<string, unknown>>().notNull().default({}),
  at: timestamp("at", { withTimezone: true }).notNull().defaultNow(),
});

export const rateLimits = pgTable(
  "rate_limits",
  {
    key: text("key").notNull(),
    windowStart: timestamp("window_start", { withTimezone: true }).notNull(),
    count: integer("count").notNull().default(0),
  },
  (table) => [
    primaryKey({
      name: "rate_limits_key_window_start_pk",
      columns: [table.key, table.windowStart],
    }),
  ],
);

export const workerHeartbeats = pgTable("worker_heartbeats", {
  id: text("id").primaryKey(),
  lastHeartbeatAt: timestamp("last_heartbeat_at", { withTimezone: true }).notNull(),
  currentSubmissionId: uuid("current_submission_id"),
});

export type ContestRow = typeof contests.$inferSelect;
export type ProblemRow = typeof problems.$inferSelect;
export type TestCaseRow = typeof testCases.$inferInsert;
export type TemplateRow = typeof templates.$inferSelect;
export type TeamRow = typeof teams.$inferSelect;
export type SessionRow = typeof sessions.$inferSelect;
export type SubmissionRow = typeof submissions.$inferSelect;
export type AlertRow = typeof alerts.$inferSelect;
export type AuditLogRow = typeof auditLog.$inferSelect;
export type RateLimitRow = typeof rateLimits.$inferSelect;
export type WorkerHeartbeatRow = typeof workerHeartbeats.$inferSelect;
