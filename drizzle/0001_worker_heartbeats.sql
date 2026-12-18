CREATE TABLE "worker_heartbeats" (
	"id" text PRIMARY KEY NOT NULL,
	"last_heartbeat_at" timestamp with time zone NOT NULL,
	"current_submission_id" uuid
);
