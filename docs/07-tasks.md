# Team tasks (three members)

Each task uses a branch and pull request. Saif reviews Salsabil's and Nada's work; Salsabil reviews Saif's work, with a focus on security.

## Saif — lead: sandbox, queue, structure, contestant interface

| ID | Day | Task | Done when |
|---|---:|---|---|
| S1 | 17 | Repository, scaffold, and CI | `pnpm check` passes |
| S2 | 17 | `isolate` + `sandbox.ts` | C++ returns AC on the server |
| S3 | 17 | `schema.ts` + `schemas.ts` (with the team) | Team agrees and changes are merged |
| S4 | 18 | Submission service and limits | Integration tests pass |
| S5 | 18 | Worker: claim, lease, and verdicts | Queue tests pass |
| S6 | 18 | SSE + problem and submission pages | Status updates live |
| S7 | 18 | Scoreboard logic and UI | Calculation tests pass |
| S8 | 19 | Deployment, swap, backup, and load test | A measured result is recorded |

## Salsabil — security and organizer tools

| ID | Day | Task | Done when |
|---|---:|---|---|
| F1 | 17 | Attack tests ATK-01 through ATK-07 | Ready to run against S2 |
| F2 | 18 | Authentication, sessions, `requireRole`, and rate limits | INT-LOGIN and INT-AUTH pass |
| F3 | 18 | Safe ZIP upload and reference-solution validation | UNIT-ZIP passes |
| F4 | 19 | Organizer pages (contest, problem, teams, CSV) + audit log | A contest can be managed in the browser |
| F5 | 19 | Headers, CSRF, route review, and attack run | Security checklist in `docs/03-security.md` passes |

## Nada — AI engineering and n8n

| ID | Day | Task | Done when |
|---|---:|---|---|
| N1 | 17 | Sample of 20 pairs | Stored in `tests/similarity-sample` |
| N2 | 18 | Tokenize, winnow, and score (pure functions) | Unit tests pass |
| N3 | 19 | Pipeline, alerts table, and threshold tuning | Caught and false-positive counts are recorded |
| N4 | 19 | Side-by-side review screen and decision flow | The judge's decision is recorded by name |
| N5 | 19 | n8n: `system_error` and alert to Telegram | Webhook is HMAC-signed |
| N6 | 20 | Video and presentation | A recorded backup is available |

## Dependencies

S3 precedes all tasks. S2 precedes S5 and F3. F2 precedes integration with S4 and F4. S5 precedes S8. N2 can proceed independently using files.

Before F2 is complete, use a `requireRole` stub only in development. Never deploy with the stub.

## Team sync

Sync for ten minutes each morning and evening. Share what is done and what is blocked. Raise blockers that last more than 45 minutes.

## Fourth member

No tasks are currently assigned. If the fourth member returns, assign E2E testing, copy review, and the landing page.
