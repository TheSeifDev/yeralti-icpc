# AGENTS.md — Yeraltı Judge

A lightweight programming-contest judge with a fair queue, isolated execution, live status, an ICPC scoreboard, and explainable similarity review.

## Stack (do not change without the lead's approval)

TypeScript strict mode · Next.js App Router (`src/`) · Tailwind · shadcn/ui · lucide-react · PostgreSQL · Drizzle · Zod · separate Node worker · `isolate` · pnpm · Vitest · Playwright.

GSAP + Lenis are for the marketing landing page only.

## Required: plan before coding

Before editing files, post this plan and wait for approval:

```text
TASK:      <ID from docs/07-tasks.md>
GOAL:      <one sentence>
READ:      <docs and existing files reviewed>
REUSE:     <existing helper, component, or library>
FILES:     <files to create or modify, one per line>
LOGIC:     <steps, states, and edge cases>
SECURITY:  <who may call it, input validation, and possible data exposure>
TESTS:     <cases to add>
NOT DOING: <out-of-scope work>
```

## Library rule

1. Search the repository first.
2. Prefer platform APIs, then maintained libraries already in `package.json`.
3. Add a library only if it replaces a real security risk or more than 30 lines of code. State its name, latest release, weekly downloads, and license. Verify that it exists on npm; never guess a package name or API.
4. Never hand-roll password hashing, session cryptography, validation, CSV parsing, ZIP reading, or SQL escaping.

## Hard rules

- Run user code only through `src/worker/sandbox.ts` (`isolate`). Never use `exec` or `eval` on user code in the web process.
- Spawn processes with `execFile` and an argument array. Never pass a shell string.
- Every route handler and server action must call `requireRole()`, parse with Zod, check ownership, then call the service.
- `proxy.ts` redirects are for UX, not authorization.
- Never expose expected outputs, hidden tests, another team's code, or similarity alerts to contestants.
- Keep database access in `src/server/**`. Client components must not import from that directory.
- Guard every verdict write with the attempt number.
- Never put secrets in code, logs, or Git. Do not use `dangerouslySetInnerHTML` with user content.
- Similarity alerts must not trigger automatic penalties. Use “needs review” in the UI, never “cheated.”

## Commands

```bash
pnpm dev        # Web application
pnpm worker     # Judge worker (Linux + isolate only; use FAKE_SANDBOX=1 elsewhere, never in production)
pnpm db:migrate
pnpm check      # tsc --noEmit && eslint && vitest run
```

## Definition of done

`pnpm check` passes; tests cover the new logic; loading, empty, and error states are handled; docs are updated when a contract changes; and one teammate reviews the pull request.

## Read by topic

Logic: `docs/02-logic.md` · Security: `docs/03-security.md` · Tests: `docs/04-testing.md` · Style: `docs/05-clean-code.md` · API: `docs/10-api.md`.
