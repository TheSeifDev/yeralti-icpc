# API contracts
All bodies are validated by Zod from `src/shared/schemas.ts` (camelCase JSON, strict request objects). Errors: `{ "error": { "code", "message" } }`. Common codes: `INVALID_JSON`/`VALIDATION_FAILED`/`INVALID_ID` (400), `UNAUTHENTICATED` (401), `FORBIDDEN` (403), `NOT_FOUND` (404), `TOO_MANY_PENDING`/`CONTEST_NOT_RUNNING`/`SUBMISSION_BUSY` (409), `COOLDOWN` (429).

Enums: language `cpp | python`; role `contestant | organizer`; status `queued | compiling | running | done | system_error`; verdict `AC | WA | TLE | MLE | RTE | CE`; kind `contest | validation`; validation_status `pending | passed | failed`; alert status `open | explanation_requested | confirmed | rejected`.

| Method + path | Role | Notes |
|---|---|---|
| POST /api/auth/login, /logout | public / any | rate limited; login `{username,password}` → `{team}`; logout → `{ok:true}` |
| GET /api/problems, /api/problems/:id | team | only published problems of the latest started contest; contestant DTOs never include validation fields |
| POST /api/submissions | contestant | `{problemId, language: "cpp"\|"python", code, idempotencyKey}` (code ≤ 64 KB UTF-8) → 201 `{id,status}`; repeating an `idempotencyKey` for the same team returns the existing submission; 409 `TOO_MANY_PENDING` (2 pending max); 409 `CONTEST_NOT_RUNNING`; 429 `COOLDOWN` (15 s per team + problem) |
| GET /api/submissions, /:id | owner / organizer | owner sees `contestantSubmissionSummary` / `contestantSubmissionDetail` (own code + compileLog); organizer DTO adds teamId, kind, attempt, leaseUntil; other teams get 404 |
| GET /api/submissions/stream | contestant | SSE `text/event-stream`; event `submission` with data `{id,status,verdict}` (`verdict` is null while not finished), delivered only to the owning team; `: keep-alive` comment every 15 s |
| GET /api/scoreboard | any logged in | `{frozen, rows}` frozen view computed server-side; rows carry per-problem cells with breakdown, frozen cells shown as `frozen` with hidden verdicts; organizers see the unfrozen view |
| POST /api/admin/contests, /problems, /teams/import | organizer | audit logged; contests `{name, startsAt, endsAt, freezeAt?}`; problems `{contestId, code, title, statementMd, timeMs, memoryKb, outputKb}`; teams/import multipart `file` CSV → `{imported:[{username,name,password}]}` (passwords shown once) |
| POST /api/admin/problems/:id/tests, /validate, /publish | organizer | tests upload multipart `archive` ZIP (≤ 50 MB) → `{testsVersion, testCount}`; validate `{language, code}` → `{id, status}` (kind=validation, no rate limits); publish requires `validationStatus=passed` and `validatedVersion=testsVersion` |
| POST /api/admin/submissions/:id/rejudge | organizer | audit logged; rejects `compiling`/`running` with 409 `SUBMISSION_BUSY`; resets to queued with attempt 0 → `{id, status}` |
| GET /api/admin/alerts, PATCH /:id | organizer | organizer-only DTO includes matches/reason/decision; PATCH `{action: "request_explanation" \| "confirm" \| "reject", note?}` |
| POST /api/alerts/:id/reply | involved team | `{reply}`; own code only → `{id, status}` |
| GET /api/admin/health | organizer | `{status, queueLength, oldestWaitSeconds, workerHeartbeatAt}`; heartbeat older than 20 s is stale → `degraded` (empty queue) or `down` (queued work); `degraded` when oldest queued wait exceeds 60 s |

DTO split: contestant problem schemas omit `validationStatus`, `validatedVersion`, `testsVersion`, and `published`; contestant submission schemas omit other teams' data and never include similarity alerts. Organizer problem/organization submission schemas include the full fields. Admin validation submissions use the organizer account and are excluded from the scoreboard.

Dev auth stub (`requireRole`): reads `x-dev-team` and `x-dev-role` (`contestant` | `organizer`) outside production; throws `AUTH_STUB_DISABLED` 503 when `NODE_ENV=production`. Replaced by real sessions in F2.
