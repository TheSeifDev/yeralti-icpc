CREATE EXTENSION IF NOT EXISTS pgcrypto;

CREATE TABLE IF NOT EXISTS "users" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  "email" text NOT NULL UNIQUE,
  "display_name" text NOT NULL,
  "role" text NOT NULL CHECK ("role" IN ('admin', 'judge', 'contestant')),
  "password_hash" text NOT NULL,
  "active" boolean NOT NULL DEFAULT true,
  "created_at" timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS "contests" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  "slug" text NOT NULL UNIQUE,
  "title" text NOT NULL,
  "starts_at" timestamptz NOT NULL,
  "ends_at" timestamptz NOT NULL,
  "freeze_at" timestamptz,
  "status" text NOT NULL DEFAULT 'draft' CHECK ("status" IN ('draft', 'running', 'frozen', 'ended')),
  "created_at" timestamptz NOT NULL DEFAULT now(),
  CHECK ("ends_at" > "starts_at")
);

CREATE TABLE IF NOT EXISTS "teams" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  "contest_id" uuid NOT NULL REFERENCES "contests"("id") ON DELETE CASCADE,
  "username" text NOT NULL,
  "name" text NOT NULL,
  "password_hash" text NOT NULL,
  "last_served_at" timestamptz,
  "created_at" timestamptz NOT NULL DEFAULT now(),
  UNIQUE ("contest_id", "username")
);

CREATE TABLE IF NOT EXISTS "contest_users" (
  "contest_id" uuid NOT NULL REFERENCES "contests"("id") ON DELETE CASCADE,
  "user_id" uuid NOT NULL REFERENCES "users"("id") ON DELETE CASCADE,
  PRIMARY KEY ("contest_id", "user_id")
);

CREATE TABLE IF NOT EXISTS "problems" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  "contest_id" uuid NOT NULL REFERENCES "contests"("id") ON DELETE CASCADE,
  "code" text NOT NULL,
  "title" text NOT NULL,
  "statement_md" text NOT NULL,
  "time_limit_ms" integer NOT NULL DEFAULT 2000,
  "memory_limit_mb" integer NOT NULL DEFAULT 256,
  "output_limit_bytes" integer NOT NULL DEFAULT 65536,
  "tests_version" integer NOT NULL DEFAULT 1,
  "published" boolean NOT NULL DEFAULT false,
  "created_at" timestamptz NOT NULL DEFAULT now(),
  UNIQUE ("contest_id", "code"),
  CHECK ("time_limit_ms" > 0 AND "memory_limit_mb" > 0 AND "output_limit_bytes" > 0)
);

CREATE TABLE IF NOT EXISTS "test_cases" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  "problem_id" uuid NOT NULL REFERENCES "problems"("id") ON DELETE CASCADE,
  "version" integer NOT NULL DEFAULT 1,
  "ordinal" integer NOT NULL,
  "input_path" text NOT NULL,
  "output_path" text NOT NULL,
  "created_at" timestamptz NOT NULL DEFAULT now(),
  UNIQUE ("problem_id", "version", "ordinal")
);

CREATE TABLE IF NOT EXISTS "submissions" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  "contest_id" uuid NOT NULL REFERENCES "contests"("id"),
  "team_id" uuid NOT NULL REFERENCES "teams"("id"),
  "problem_id" uuid NOT NULL REFERENCES "problems"("id"),
  "language" text NOT NULL CHECK ("language" IN ('cpp', 'python', 'java', 'rust')),
  "source_code" text NOT NULL,
  "idempotency_key" text NOT NULL,
  "status" text NOT NULL DEFAULT 'queued',
  "verdict" text,
  "attempt" integer NOT NULL DEFAULT 0,
  "lease_owner" text,
  "lease_until" timestamptz,
  "failed_test" integer,
  "time_ms" integer,
  "memory_kb" integer,
  "compile_log" text,
  "created_at" timestamptz NOT NULL DEFAULT now(),
  "judged_at" timestamptz,
  UNIQUE ("team_id", "idempotency_key")
);

CREATE INDEX IF NOT EXISTS "submissions_queue_idx" ON "submissions" ("status", "created_at");
CREATE INDEX IF NOT EXISTS "submissions_team_problem_idx" ON "submissions" ("team_id", "problem_id", "created_at");

CREATE TABLE IF NOT EXISTS "sessions" (
  "token_hash" text PRIMARY KEY,
  "user_id" uuid REFERENCES "users"("id") ON DELETE CASCADE,
  "team_id" uuid REFERENCES "teams"("id") ON DELETE CASCADE,
  "expires_at" timestamptz NOT NULL,
  "created_at" timestamptz NOT NULL DEFAULT now(),
  CHECK (("user_id" IS NOT NULL) <> ("team_id" IS NOT NULL))
);

CREATE TABLE IF NOT EXISTS "similarity_alerts" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  "contest_id" uuid NOT NULL REFERENCES "contests"("id"),
  "submission_a_id" uuid NOT NULL REFERENCES "submissions"("id"),
  "submission_b_id" uuid NOT NULL REFERENCES "submissions"("id"),
  "score" numeric(8, 6) NOT NULL CHECK ("score" >= 0 AND "score" <= 1),
  "matches_json" jsonb NOT NULL,
  "reason" text NOT NULL,
  "status" text NOT NULL DEFAULT 'open',
  "explanation_requested_at" timestamptz,
  "team_reply" text,
  "decided_by" uuid REFERENCES "users"("id"),
  "decided_at" timestamptz,
  "created_at" timestamptz NOT NULL DEFAULT now(),
  UNIQUE ("submission_a_id", "submission_b_id")
);

CREATE TABLE IF NOT EXISTS "audit_log" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  "actor_id" uuid REFERENCES "users"("id"),
  "action" text NOT NULL,
  "target" text NOT NULL,
  "meta_json" jsonb NOT NULL,
  "created_at" timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS "notifications" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  "event" text NOT NULL,
  "payload_json" jsonb NOT NULL,
  "delivered_at" timestamptz,
  "attempts" integer NOT NULL DEFAULT 0,
  "created_at" timestamptz NOT NULL DEFAULT now()
);
