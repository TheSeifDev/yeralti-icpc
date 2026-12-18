CREATE TYPE "public"."alert_status" AS ENUM('open', 'explanation_requested', 'confirmed', 'rejected');--> statement-breakpoint
CREATE TYPE "public"."language" AS ENUM('cpp', 'python');--> statement-breakpoint
CREATE TYPE "public"."role" AS ENUM('contestant', 'organizer');--> statement-breakpoint
CREATE TYPE "public"."submission_kind" AS ENUM('contest', 'validation');--> statement-breakpoint
CREATE TYPE "public"."submission_status" AS ENUM('queued', 'compiling', 'running', 'done', 'system_error');--> statement-breakpoint
CREATE TYPE "public"."validation_status" AS ENUM('pending', 'passed', 'failed');--> statement-breakpoint
CREATE TYPE "public"."verdict" AS ENUM('AC', 'WA', 'TLE', 'MLE', 'RTE', 'CE');--> statement-breakpoint
CREATE TABLE "alerts" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"problem_id" uuid NOT NULL,
	"sub_a" uuid NOT NULL,
	"sub_b" uuid NOT NULL,
	"score" double precision NOT NULL,
	"matches_json" jsonb NOT NULL,
	"reason" text NOT NULL,
	"status" "alert_status" DEFAULT 'open' NOT NULL,
	"explanation_requested_at" timestamp with time zone,
	"team_reply" text,
	"decided_by" uuid,
	"decided_at" timestamp with time zone,
	CONSTRAINT "alerts_sub_a_sub_b_unique" UNIQUE("sub_a","sub_b")
);
--> statement-breakpoint
CREATE TABLE "audit_log" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"actor_id" uuid NOT NULL,
	"action" text NOT NULL,
	"target" text NOT NULL,
	"meta_json" jsonb DEFAULT '{}'::jsonb NOT NULL,
	"at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "contests" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"name" text NOT NULL,
	"starts_at" timestamp with time zone NOT NULL,
	"ends_at" timestamp with time zone NOT NULL,
	"freeze_at" timestamp with time zone
);
--> statement-breakpoint
CREATE TABLE "problems" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"contest_id" uuid NOT NULL,
	"code" text NOT NULL,
	"title" text NOT NULL,
	"statement_md" text NOT NULL,
	"time_ms" integer NOT NULL,
	"memory_kb" integer NOT NULL,
	"output_kb" integer NOT NULL,
	"tests_version" integer DEFAULT 0 NOT NULL,
	"published" boolean DEFAULT false NOT NULL,
	"validation_status" "validation_status" DEFAULT 'pending' NOT NULL,
	"validated_version" integer,
	CONSTRAINT "problems_contest_id_code_unique" UNIQUE("contest_id","code")
);
--> statement-breakpoint
CREATE TABLE "rate_limits" (
	"key" text NOT NULL,
	"window_start" timestamp with time zone NOT NULL,
	"count" integer DEFAULT 0 NOT NULL,
	CONSTRAINT "rate_limits_key_window_start_pk" PRIMARY KEY("key","window_start")
);
--> statement-breakpoint
CREATE TABLE "sessions" (
	"token_hash" text PRIMARY KEY NOT NULL,
	"team_id" uuid NOT NULL,
	"expires_at" timestamp with time zone NOT NULL
);
--> statement-breakpoint
CREATE TABLE "submissions" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"team_id" uuid NOT NULL,
	"problem_id" uuid NOT NULL,
	"language" "language" NOT NULL,
	"code" text NOT NULL,
	"status" "submission_status" DEFAULT 'queued' NOT NULL,
	"verdict" "verdict",
	"kind" "submission_kind" DEFAULT 'contest' NOT NULL,
	"attempt" integer DEFAULT 0 NOT NULL,
	"lease_until" timestamp with time zone,
	"failed_test" integer,
	"time_ms" integer,
	"memory_kb" integer,
	"compile_log" text,
	"idempotency_key" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"judged_at" timestamp with time zone,
	CONSTRAINT "submissions_team_id_idempotency_key_unique" UNIQUE("team_id","idempotency_key")
);
--> statement-breakpoint
CREATE TABLE "teams" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"username" text NOT NULL,
	"name" text NOT NULL,
	"password_hash" text NOT NULL,
	"role" "role" DEFAULT 'contestant' NOT NULL,
	"last_served_at" timestamp with time zone,
	CONSTRAINT "teams_username_unique" UNIQUE("username")
);
--> statement-breakpoint
CREATE TABLE "templates" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"problem_id" uuid NOT NULL,
	"language" "language" NOT NULL,
	"code" text NOT NULL,
	CONSTRAINT "templates_problem_language_unique" UNIQUE("problem_id","language")
);
--> statement-breakpoint
CREATE TABLE "test_cases" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"problem_id" uuid NOT NULL,
	"version" integer NOT NULL,
	"ord" integer NOT NULL,
	"input_path" text NOT NULL,
	"output_path" text NOT NULL,
	CONSTRAINT "test_cases_problem_version_ord_unique" UNIQUE("problem_id","version","ord")
);
--> statement-breakpoint
ALTER TABLE "alerts" ADD CONSTRAINT "alerts_problem_id_problems_id_fk" FOREIGN KEY ("problem_id") REFERENCES "public"."problems"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "alerts" ADD CONSTRAINT "alerts_sub_a_submissions_id_fk" FOREIGN KEY ("sub_a") REFERENCES "public"."submissions"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "alerts" ADD CONSTRAINT "alerts_sub_b_submissions_id_fk" FOREIGN KEY ("sub_b") REFERENCES "public"."submissions"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "alerts" ADD CONSTRAINT "alerts_decided_by_teams_id_fk" FOREIGN KEY ("decided_by") REFERENCES "public"."teams"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "audit_log" ADD CONSTRAINT "audit_log_actor_id_teams_id_fk" FOREIGN KEY ("actor_id") REFERENCES "public"."teams"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "problems" ADD CONSTRAINT "problems_contest_id_contests_id_fk" FOREIGN KEY ("contest_id") REFERENCES "public"."contests"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "sessions" ADD CONSTRAINT "sessions_team_id_teams_id_fk" FOREIGN KEY ("team_id") REFERENCES "public"."teams"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "submissions" ADD CONSTRAINT "submissions_team_id_teams_id_fk" FOREIGN KEY ("team_id") REFERENCES "public"."teams"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "submissions" ADD CONSTRAINT "submissions_problem_id_problems_id_fk" FOREIGN KEY ("problem_id") REFERENCES "public"."problems"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "templates" ADD CONSTRAINT "templates_problem_id_problems_id_fk" FOREIGN KEY ("problem_id") REFERENCES "public"."problems"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "test_cases" ADD CONSTRAINT "test_cases_problem_id_problems_id_fk" FOREIGN KEY ("problem_id") REFERENCES "public"."problems"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "submissions_status_created_at_idx" ON "submissions" USING btree ("status","created_at");--> statement-breakpoint
CREATE INDEX "submissions_team_id_problem_id_created_at_idx" ON "submissions" USING btree ("team_id","problem_id","created_at");