# Yeraltı ICPC — `feat/Salsabil-core`

Security guards, input/archive validation, audit logging, and temporary review stubs for `S2–S8`.

## Scope & Ownership
- **Primary scope:** Auth guards, rate limiting, `src/proxy.ts`, CSV/ZIP archive checks, audit logs, and security/attack tests (`ATK-01`–`ATK-07`).
- **Temporary stubs (`S2–S8`):** `src/shared/*`, `src/server/db/schema.ts`, `src/server/judge/sandbox.ts`, `src/worker/lease-queue.ts`, and placeholder route/service files are temporary review bridges only; they do not replace Seif's dedicated branches (`S1-foundation`, `landing-awwwards`).
- **Excluded from this branch:** Similarity analysis, n8n notifications, and marketing UI assets stay isolated in `feat/core-salsabil-DB` or Seif's branches.

## Structure
```text
src/
  proxy.ts
  config.ts
  lib/utils.ts
  shared/contracts.ts
  shared/schemas.ts
  server/
    auth/
    db/schema.ts
    judge/sandbox.ts
    services/
    csv.ts
    zip.ts
  worker/lease-queue.ts
  app/
    (contest)/page.tsx
    api/
tests/
  attacks/
  integration/
  unit/
scripts/health-check.sh
git status --short
git rev-list --left-right --count HEAD...upstream/feat/Salsabil-core
./scripts/health-check.sh [http://127.0.0.1:3000](http://127.0.0.1:3000)
pytest -q tests/test_security_components.py
