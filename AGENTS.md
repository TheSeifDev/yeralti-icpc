# AGENTS.md — Yeraltı Judge

Lightweight programming-contest judge: fair queue, isolated execution (isolate), live status, ICPC scoreboard, explainable similarity review.

## Stack (do not change without the lead's approval)
TypeScript strict · Next.js App Router (`src/`) · Tailwind · shadcn/ui · lucide-react · PostgreSQL · Drizzle · Zod · separate Node worker · isolate · pnpm · Vitest · Playwright.
GSAP + Lenis: marketing landing page ONLY.

## Mandatory: plan before code
Before editing anything, reply with this block and wait for approval:

    TASK:      <id from docs/07-tasks.md>
    GOAL:      <one sentence>
    READ:      <docs and existing files you read>
    REUSE:     <existing helper / component / library you will use>
    FILES:     <create / modify, one line each>
    LOGIC:     <steps, states, edge cases>
    SECURITY:  <who may call it, input validation, what could leak>
    TESTS:     <cases you will add>
    NOT DOING: <out of scope>

## Library rule
1. Search the repo first. 2. Platform API. 3. A maintained library already in package.json.
4. A new library only if it replaces real risk or >30 lines: state name, last release, weekly downloads, licence. Verify it exists on npm; never guess a package name or an API.
5. Never hand-roll: password hashing, sessions crypto, validation, CSV parsing, ZIP reading, SQL escaping.

## Hard rules
- User code runs ONLY through `src/worker/sandbox.ts` (isolate). Never `exec`/`eval` it in the web process.
- Spawn processes with `execFile` and an argument array. Never a shell string.
- Every route handler / server action: `requireRole()` → Zod parse → ownership check → service call.
- `proxy.ts` redirects are UX, not authorization.
- Expected outputs, hidden tests, other teams' code and similarity alerts never reach a contestant.
- DB access only in `src/server/**`; client components never import from it.
- Every verdict write is guarded by the attempt number.
- No secrets in code, logs or git. No `dangerouslySetInnerHTML` with user content.
- No auto-penalty for similarity. UI wording is "needs review", never "cheated".

## Commands
    pnpm dev        # web
    pnpm worker     # judge worker (Linux + isolate only; use FAKE_SANDBOX=1 elsewhere, never in production)
    pnpm db:migrate
    pnpm check      # tsc --noEmit && eslint && vitest run

## Definition of done
`pnpm check` passes · tests for the new logic · loading/empty/error states · docs updated if a contract changed · PR reviewed by one teammate.

## Read by topic
logic → docs/02 · security → docs/03 · tests → docs/04 · style → docs/05 · API → docs/10
