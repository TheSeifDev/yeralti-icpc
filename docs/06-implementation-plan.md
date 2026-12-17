# Implementation plan

## Priority
- **P0 (no demo without it):** login, problem + tests, submit, isolate judge, queue, live status, scoreboard.
- **P1:** organizer dashboard, CSV import, similarity + review screen, attack and load tests, health page.
- **P2:** landing animations, n8n, team reply flow, Memgraph graph, reports.

## Step 0 — tonight, 17/12
1. Day 1 form before 23:59.
2. GitHub repo, add this kit.
3. On the server: install isolate, compile and run hello-world in a box (`08-deploy.md`). **If it fails, ask organizers now.**
4. Scaffold:
```bash
pnpm create next-app@latest . --ts --tailwind --app --src-dir --eslint
pnpm dlx shadcn@latest init
pnpm add zod drizzle-orm postgres @node-rs/argon2 lucide-react pino
pnpm add -D drizzle-kit vitest tsx @playwright/test
```
If the folder is not empty, scaffold in a new folder then move the kit in.
5. Agree on `shared/schemas.ts` and `db/schema.ts` together — this unblocks parallel work.

**Gate:** a C++ submission returns AC on the server (a script is enough).

## 18/12 — full loop
Schema + migrations, auth, submit API, worker + queue, SSE, problem upload + validation, scoreboard, contestant pages.
**Gate:** a small contest runs end to end from the browser. Deploy by evening.

## 19/12 — trust
Organizer dashboard, similarity, review screen, authz tests, attack tests, 100-submission load test, backup.
**Gate:** all ATK pass, 0 lost submissions. **Feature freeze 23:00.**

## 20/12 — ship
Fixes only, README, rehearse twice, record backup video, submit with hours to spare (check the exact closing time).

## Cut order if late
Memgraph → landing motion → n8n → team reply → CSV import (use a seed script) → Python (C++ only).
Never cut: isolation, authorization, attempt guard.

## After the event
The server is wiped on 23/12: export the database and keep deploy scripts in git.
