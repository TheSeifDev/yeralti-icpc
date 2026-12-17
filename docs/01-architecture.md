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

## Folders
```
src/
  app/
    (marketing)/            landing (GSAP + Lenis)
    (auth)/login/
    (contest)/problems/  problems/[id]/  submissions/  scoreboard/
    (admin)/contests/ problems/ teams/ alerts/ health/
    api/
  components/ui/            shadcn (generated, don't hand-edit)
  components/<feature>/
  server/
    db/schema.ts  db/client.ts
    auth/         session.ts  guards.ts  password.ts
    services/     submissions.ts contests.ts problems.ts teams.ts alerts.ts
    judge/        verdict.ts  compare.ts  scoreboard.ts   (pure functions)
    similarity/   tokenize.ts winnow.ts score.ts          (pure functions)
  shared/schemas.ts         Zod contracts used by client and server
  worker/         index.ts queue.ts sandbox.ts languages.ts
tests/  unit/ integration/ e2e/ attacks/ similarity-sample/
```

## Libraries
| الحاجة | المكتبة |
|---|---|
| Validation | zod |
| ORM + migrations | drizzle-orm, drizzle-kit, postgres |
| Password hashing | @node-rs/argon2 |
| Forms | react-hook-form + shadcn Form |
| Tables | @tanstack/react-table |
| Code editor | @uiw/react-codemirror + lang-cpp / lang-python |
| CSV | papaparse |
| ZIP | yauzl |
| Tokenizing for similarity | web-tree-sitter + cpp / python grammars |
| Logs | pino |
| Tests | vitest, @playwright/test |
| Landing motion | gsap, @gsap/react, lenis |

مفيش Redis ولا Docker إجباري ولا state library: مش محتاجينهم.

## Database
| Table | Columns |
|---|---|
| contests | id, name, starts_at, ends_at, freeze_at |
| problems | id, contest_id, code, title, statement_md, time_ms, memory_kb, output_kb, tests_version, published |
| test_cases | id, problem_id, version, ord, input_path, output_path |
| templates | id, problem_id, language, code |
| teams | id, username (unique), name, password_hash, role (`contestant`/`organizer`), last_served_at |
| sessions | token_hash, team_id, expires_at |
| submissions | id, team_id, problem_id, language, code, status, verdict, attempt, lease_until, failed_test, time_ms, memory_kb, compile_log, idempotency_key, created_at, judged_at |
| alerts | id, problem_id, sub_a, sub_b, score, matches_json, reason, status, explanation_requested_at, team_reply, decided_by, decided_at |
| audit_log | id, actor_id, action, target, meta_json, at |

Indexes: `submissions(status, created_at)`, `(team_id, problem_id, created_at)`; unique `(team_id, idempotency_key)`; unique `alerts(sub_a, sub_b)`.

## Live updates
SSE route: the worker does `NOTIFY submission_changed`; the server `LISTEN`s (one shared connection) and pushes only to the owning team. Client falls back to polling every 3s.

## Memory budget (2 GB)
Add 2 GB swap. One worker, one judging job at a time. Build **off** the server (`output: "standalone"`). No Memgraph during a contest unless load-tested.
