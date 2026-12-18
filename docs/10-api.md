# API contracts
All bodies are validated by Zod from `src/shared/schemas.ts` (camelCase JSON, strict request objects). Errors: `{ "error": { "code", "message" } }`.

Enums: language `cpp | python`; role `contestant | organizer`; status `queued | compiling | running | done | system_error`; verdict `AC | WA | TLE | MLE | RTE | CE`; kind `contest | validation`; validation_status `pending | passed | failed`; alert status `open | explanation_requested | confirmed | rejected`.

| Method + path | Role | Notes |
|---|---|---|
| POST /api/auth/login, /logout | public / any | rate limited; login `{username,password}` → `{team}`; logout → `{ok:true}` |
| GET /api/problems, /api/problems/:id | team | only published, only after start; contestant DTOs never include validation fields |
| POST /api/submissions | team | `{problemId, language: "cpp"\|"python", code, idempotencyKey}` (code ≤ 64 KB UTF-8) → 201 `{id,status}`; 409 `TOO_MANY_PENDING`; 429 `COOLDOWN` |
| GET /api/submissions, /:id | owner / organizer | owner sees `contestantSubmissionSummary` / `contestantSubmissionDetail` (own code + compileLog); organizer DTO adds teamId, kind, attempt, leaseUntil |
| GET /api/submissions/stream | team | SSE `{id,status,verdict}` (`verdict` is null while not finished) |
| GET /api/scoreboard | any logged in | `{frozen, rows}` frozen view computed server-side; rows carry per-problem cells with breakdown, frozen cells shown as `frozen` |
| POST /api/admin/contests, /problems, /teams/import | organizer | audit logged; contests `{name, startsAt, endsAt, freezeAt?}`; problems `{contestId, code, title, statementMd, timeMs, memoryKb, outputKb}`; teams/import multipart `file` CSV → `{imported:[{username,name,password}]}` (passwords shown once) |
| POST /api/admin/problems/:id/tests, /validate, /publish | organizer | tests upload multipart `archive` ZIP (≤ 50 MB) → `{testsVersion, testCount}`; validate `{language, code}` → `{id, status}` (kind=validation, no rate limits); publish requires `validationStatus=passed` and `validatedVersion=testsVersion` |
| POST /api/admin/submissions/:id/rejudge | organizer | audit logged; → `{id, status}` |
| GET /api/admin/alerts, PATCH /:id | organizer | organizer-only DTO includes matches/reason/decision; PATCH `{action: "request_explanation" \| "confirm" \| "reject", note?}` |
| POST /api/alerts/:id/reply | involved team | `{reply}`; own code only → `{id, status}` |
| GET /api/admin/health | organizer | `{status, queueLength, oldestWaitSeconds, workerHeartbeatAt}` |

DTO split: contestant problem schemas omit `validationStatus`, `validatedVersion`, `testsVersion`, and `published`; contestant submission schemas omit other teams' data and never include similarity alerts. Organizer problem/organization submission schemas include the full fields. Admin validation submissions use the organizer account and are excluded from the scoreboard.

Dev auth stub (`requireRole`): reads `x-dev-team` and `x-dev-role` (`contestant` | `organizer`) outside production; throws `AUTH_STUB_DISABLED` 503 when `NODE_ENV=production`. Replaced by real sessions in F2.
