import {
  boolean,
  index,
  integer,
  jsonb,
  numeric,
  pgTable,
  primaryKey,
  text,
  timestamp,
  uniqueIndex,
  uuid,
} from "drizzle-orm/pg-core";

const id = () => uuid("id").defaultRandom().primaryKey();
const createdAt = () => timestamp("created_at", { withTimezone: true }).defaultNow().notNull();

export const users = pgTable(
  "users",
  {
    id: id(),
    email: text("email").notNull(),
    displayName: text("display_name").notNull(),
    role: text("role").notNull(),
    passwordHash: text("password_hash").notNull(),
    active: boolean("active").default(true).notNull(),
    createdAt: createdAt(),
  },
  (table) => [uniqueIndex("users_email_uq").on(table.email)],
);

export const contests = pgTable(
  "contests",
  {
    id: id(),
    slug: text("slug").notNull(),
    title: text("title").notNull(),
    startsAt: timestamp("starts_at", { withTimezone: true }).notNull(),
    endsAt: timestamp("ends_at", { withTimezone: true }).notNull(),
    freezeAt: timestamp("freeze_at", { withTimezone: true }),
    status: text("status").default("draft").notNull(),
    createdAt: createdAt(),
  },
  (table) => [uniqueIndex("contests_slug_uq").on(table.slug)],
);

export const teams = pgTable(
  "teams",
  {
    id: id(),
    contestId: uuid("contest_id").notNull().references(() => contests.id, { onDelete: "cascade" }),
    username: text("username").notNull(),
    name: text("name").notNull(),
    passwordHash: text("password_hash").notNull(),
    lastServedAt: timestamp("last_served_at", { withTimezone: true }),
    createdAt: createdAt(),
  },
  (table) => [
    uniqueIndex("teams_contest_username_uq").on(table.contestId, table.username),
    index("teams_contest_idx").on(table.contestId),
  ],
);

export const contestUsers = pgTable(
  "contest_users",
  {
    contestId: uuid("contest_id").notNull().references(() => contests.id, { onDelete: "cascade" }),
    userId: uuid("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  },
  (table) => [primaryKey({ columns: [table.contestId, table.userId] })],
);

export const problems = pgTable(
  "problems",
  {
    id: id(),
    contestId: uuid("contest_id").notNull().references(() => contests.id, { onDelete: "cascade" }),
    code: text("code").notNull(),
    title: text("title").notNull(),
    statementMd: text("statement_md").notNull(),
    timeLimitMs: integer("time_limit_ms").default(2000).notNull(),
    memoryLimitMb: integer("memory_limit_mb").default(256).notNull(),
    outputLimitBytes: integer("output_limit_bytes").default(65536).notNull(),
    testsVersion: integer("tests_version").default(1).notNull(),
    published: boolean("published").default(false).notNull(),
    createdAt: createdAt(),
  },
  (table) => [uniqueIndex("problems_contest_code_uq").on(table.contestId, table.code)],
);

export const testCases = pgTable(
  "test_cases",
  {
    id: id(),
    problemId: uuid("problem_id").notNull().references(() => problems.id, { onDelete: "cascade" }),
    version: integer("version").default(1).notNull(),
    ordinal: integer("ordinal").notNull(),
    inputPath: text("input_path").notNull(),
    outputPath: text("output_path").notNull(),
    createdAt: createdAt(),
  },
  (table) => [uniqueIndex("test_cases_problem_version_ordinal_uq").on(table.problemId, table.version, table.ordinal)],
);

export const submissions = pgTable(
  "submissions",
  {
    id: id(),
    contestId: uuid("contest_id").notNull().references(() => contests.id),
    teamId: uuid("team_id").notNull().references(() => teams.id),
    problemId: uuid("problem_id").notNull().references(() => problems.id),
    language: text("language").notNull(),
    sourceCode: text("source_code").notNull(),
    idempotencyKey: text("idempotency_key").notNull(),
    status: text("status").default("queued").notNull(),
    verdict: text("verdict"),
    attempt: integer("attempt").default(0).notNull(),
    leaseOwner: text("lease_owner"),
    leaseUntil: timestamp("lease_until", { withTimezone: true }),
    failedTest: integer("failed_test"),
    timeMs: integer("time_ms"),
    memoryKb: integer("memory_kb"),
    compileLog: text("compile_log"),
    createdAt: createdAt(),
    judgedAt: timestamp("judged_at", { withTimezone: true }),
  },
  (table) => [
    uniqueIndex("submissions_team_idempotency_uq").on(table.teamId, table.idempotencyKey),
    index("submissions_queue_idx").on(table.status, table.createdAt),
    index("submissions_team_problem_idx").on(table.teamId, table.problemId, table.createdAt),
  ],
);

export const sessions = pgTable(
  "sessions",
  {
    tokenHash: text("token_hash").primaryKey(),
    userId: uuid("user_id").references(() => users.id, { onDelete: "cascade" }),
    teamId: uuid("team_id").references(() => teams.id, { onDelete: "cascade" }),
    expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
    createdAt: createdAt(),
  },
);

export const similarityAlerts = pgTable(
  "similarity_alerts",
  {
    id: id(),
    contestId: uuid("contest_id").notNull().references(() => contests.id),
    submissionAId: uuid("submission_a_id").notNull().references(() => submissions.id),
    submissionBId: uuid("submission_b_id").notNull().references(() => submissions.id),
    score: numeric("score", { precision: 8, scale: 6 }).notNull(),
    matchesJson: jsonb("matches_json").notNull(),
    reason: text("reason").notNull(),
    status: text("status").default("open").notNull(),
    explanationRequestedAt: timestamp("explanation_requested_at", { withTimezone: true }),
    teamReply: text("team_reply"),
    decidedBy: uuid("decided_by").references(() => users.id),
    decidedAt: timestamp("decided_at", { withTimezone: true }),
    createdAt: createdAt(),
  },
  (table) => [uniqueIndex("similarity_alert_pair_uq").on(table.submissionAId, table.submissionBId)],
);

export const auditLog = pgTable(
  "audit_log",
  {
    id: id(),
    actorId: uuid("actor_id").references(() => users.id),
    action: text("action").notNull(),
    target: text("target").notNull(),
    metaJson: jsonb("meta_json").notNull(),
    createdAt: createdAt(),
  },
  (table) => [index("audit_log_created_idx").on(table.createdAt)],
);

export const notifications = pgTable(
  "notifications",
  {
    id: id(),
    event: text("event").notNull(),
    payloadJson: jsonb("payload_json").notNull(),
    deliveredAt: timestamp("delivered_at", { withTimezone: true }),
    attempts: integer("attempts").default(0).notNull(),
    createdAt: createdAt(),
  },
);
