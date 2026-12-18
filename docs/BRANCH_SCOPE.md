# Branch Scope — `feat/Salsabil-core`

- **Owner:** Salsabil (Security & Core Guards)
- **Primary scope:** Auth guards, rate limiting, CSRF/proxy checks, CSV/ZIP archive validation, audit logging, and security/attack tests (`ATK-01`–`ATK-07`).
- **Temporary review stubs (Seif S2–S8):** `src/shared/contracts.ts`, `src/shared/schemas.ts`, `src/server/db/schema.ts`, `src/server/judge/sandbox.ts`, `src/worker/lease-queue.ts`, and placeholder route/service files are strictly temporary bridges for review and **do not** replace Seif's dedicated UI/contest branches (`S1-foundation`, `landing-awwwards`).
- **Related branches:**
  - `feat/core-salsabil-DB`: Scoped similarity/notification modules and sample fixtures (kept isolated from `main` merges that would delete UI assets).
  - `main`: Target integration branch.
