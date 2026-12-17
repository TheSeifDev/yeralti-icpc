# API contracts
All bodies validated by Zod from `src/shared/schemas.ts`. Errors: `{ "error": { "code", "message" } }`.

| Method + path | Role | Notes |
|---|---|---|
| POST /api/auth/login, /logout | public / any | rate limited |
| GET /api/problems, /api/problems/:id | team | only published, only after start |
| POST /api/submissions | team | `{problemId, language: "cpp"\|"python", code, idempotencyKey}` → 201 `{id,status}`; 409 `TOO_MANY_PENDING`; 429 `COOLDOWN` |
| GET /api/submissions, /:id | owner / organizer | |
| GET /api/submissions/stream | team | SSE `{id,status,verdict}` |
| GET /api/scoreboard | any logged in | frozen view computed server-side |
| POST /api/admin/contests, /problems, /teams/import | organizer | audit logged |
| POST /api/admin/problems/:id/tests, /validate, /publish | organizer | publish requires AC validation |
| POST /api/admin/submissions/:id/rejudge | organizer | audit logged |
| GET /api/admin/alerts, PATCH /:id | organizer | `request_explanation \| confirm \| reject` + note |
| POST /api/alerts/:id/reply | involved team | own code only |
| GET /api/admin/health | organizer | queue length, oldest wait, worker heartbeat |

Admin validation submissions use the organizer account and are excluded from the scoreboard.
