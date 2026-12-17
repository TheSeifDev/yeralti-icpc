# Testing

| Layer | Tool | Covers |
|---|---|---|
| Unit | vitest | compare, verdict mapping, scoreboard, winnowing, zip/csv/hmac, zod schemas |
| Integration (real Postgres) | vitest | claim fairness, lease/attempt guard, rate limits, authorization |
| Sandbox (server only) | vitest + isolate | every verdict + attacks |
| E2E | playwright | organizer creates problem → team submits → scoreboard |
| Load | script `tests/load.ts` | 100 submissions at once |

## Must-have cases
**Verdicts:** AC, WA, TLE (loop), MLE, RTE (segfault, exit 1, Python exception), CE (C++ and Python), output limit.

**Queue:** 10 concurrent claims → no submission claimed twice · team A has 2 queued and team B 1 → B is served before A's second · stale attempt cannot write · killed worker → job returns · 3 failures → system_error · 20 parallel POSTs from one team → at most 2 pending.

**Scoreboard:** AC first try · 2 WA then AC (+40) · CE ignored · submissions after AC ignored · exactly at freeze_at · earlier pending · tie-breaks.

**Authorization:** team A gets 404 for team B's submission; contestant gets 403/404 on every `/api/admin/*`; scoreboard JSON contains no hidden verdicts after freeze.

**Similarity sample (~20 pairs):** renamed variables · reordered functions · changed comments · independent solutions · same template. Report caught copies and false flags **as measured**, and say the sample is small. Tune the threshold on half, report on the other half.

## Attack files (`tests/attacks/`)
ATK-01 read `/etc/shadow` and the app `.env` · 02 open a socket · 03 fork loop · 04 `while(true)` and `sleep(100)` · 05 allocate 2 GB · 06 endless print · 07 compile bomb. Run them **only** through the sandbox on the server.

## Acceptance
100 submissions: 0 lost, 0 judged twice, record total time and p95 wait. Say only measured numbers in the pitch.
