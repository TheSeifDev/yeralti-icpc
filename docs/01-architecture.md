# Architecture

```mermaid
flowchart TD
  B[Browser] -->|HTTPS| C[Caddy]
  C --> W[Next.js: UI + API + SSE]
  W --> DB[(PostgreSQL: data + queue)]
  J[Judge Worker] --> DB
  J --> I[isolate sandbox]
  J --> S[Similarity]
  S --> DB
  W -. signed webhook .-> N[n8n Cloud]
```

## Proposed folders

```text
src/
  app/
    (marketing)/            landing page (GSAP + Lenis)
    (auth)/login/
    (contest)/problems/  problems/[id]/  submissions/  scoreboard/
    (admin)/contests/ problems/ teams/ alerts/ health/
    api/
  components/ui/            shadcn (generated; do not hand-edit)
  components/<feature>/
  server/
    db/schema.ts  db/client.ts
    auth/         session.ts  guards.ts  password.ts
    services/     submissions.ts contests.ts problems.ts teams.ts alerts.ts
    judge/        verdict.ts  compare.ts  scoreboard.ts   (pure functions)
    similarity/   tokenize.ts winnow.ts score.ts          (pure functions)
  shared/schemas.ts         Zod contracts shared by client and server
  worker/                   index.ts queue.ts sandbox.ts languages.ts
tests/  unit/ integration/ e2e/ attacks/ similarity-sample/
```

## Proposed libraries

| Purpose | Library |
|---|---|
| Validation | zod |
| ORM and migrations | drizzle-orm, drizzle-kit, postgres |
| Password hashing | @node-rs/argon2 |
| Forms | react-hook-form + shadcn Form |
| Tables | @tanstack/react-table |
| Code editor | @uiw/react-codemirror + lang-cpp / lang-python |
| CSV | papaparse |
| ZIP | yauzl |
| Similarity tokenization | web-tree-sitter + C++ / Python grammars |
| Logging | pino |
| Tests | vitest, @playwright/test |
| Landing-page motion | gsap, @gsap/react, lenis |

Redis, mandatory Docker, and a separate state-management library are not needed for the current scope.

## Database tables

| Table | Main columns |
|---|---|
| contests | id, name, starts_at, ends_at, freeze_at (nullable = no freeze) |
| problems | id, contest_id, code, title, statement_md, time_ms, memory_kb, output_kb, tests_version, published, validation_status (`pending` / `passed` / `failed`), validated_version (nullable) |
| test_cases | id, problem_id, version, ord, input_path, output_path |
| templates | id, problem_id, language, code |
| teams | id, username (unique), name, password_hash, role (`contestant` / `organizer`), last_served_at |
| sessions | token_hash, team_id, expires_at |
| submissions | id, team_id, problem_id, language, code, status, verdict, kind (`contest` / `validation`), attempt, lease_until, failed_test, time_ms, memory_kb, compile_log, idempotency_key, created_at, judged_at |
| alerts | id, problem_id, sub_a, sub_b, score, matches_json, reason, status, explanation_requested_at, team_reply, decided_by, decided_at |
| audit_log | id, actor_id, action, target, meta_json, at |
| rate_limits | key, window_start, count (primary key `(key, window_start)`) |
| worker_heartbeats | id, last_heartbeat_at, current_submission_id |

Enums are PostgreSQL enums: `role`, `language` (`cpp` / `python`), `submission_status`, `verdict`, `submission_kind`, `validation_status`, `alert_status`.

Constraints and indexes: `problems(contest_id, code)` unique; `test_cases(problem_id, version, ord)` unique; `templates(problem_id, language)` unique; `submissions(status, created_at)` and `(team_id, problem_id, created_at)` indexes; unique `submissions(team_id, idempotency_key)`; unique `alerts(sub_a, sub_b)`.

Validation submissions (`kind = 'validation'`) use the organizer account, are judged through the same pipeline, and are excluded from the scoreboard. Workers update `problems.validation_status` and `problems.validated_version`; a problem is publishable only when `validation_status = 'passed'` and `validated_version = tests_version`. Test files live under `DATA_DIR/problems/<problem_id>/v<version>/<k>.in` and `.out`.

## Live updates

The worker sends `NOTIFY submission_changed`. The server listens through one shared connection and sends `submission` SSE events carrying only `{id,status,verdict}` to the team that owns the submission, plus a `: keep-alive` comment every 15 seconds. The client falls back to polling `/api/submissions` every three seconds if the stream disconnects. Scoreboard payloads are computed server-side, so frozen submissions never expose hidden verdicts to contestants.

## Worker and sandbox

- `src/worker/sandbox.ts` is the only place user code runs. It spawns `isolate` with `execFile` and an argument array, uses a fresh box per test, keeps expected outputs on the host, and cleans up best-effort.
- `FAKE_SANDBOX=1` simulates compile/run outcomes without executing user code. It is for local development and tests only; the worker refuses to start with it when `NODE_ENV=production`.
- Queue claims use `FOR UPDATE SKIP LOCKED` with round-robin fairness by `teams.last_served_at`, leases are extended by a heartbeat, and expired leases are reaped back to `queued` until the attempt limit is reached (`system_error` after three attempts). Verdict writes are guarded by submission id and attempt.

## Memory budget for the 2 GB server

Add 2 GB of swap. Run one worker and judge one job at a time. Build away from the server with `output: "standalone"`. Do not run Memgraph during a contest unless it has passed load testing.
