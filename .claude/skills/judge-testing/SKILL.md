---
name: judge-testing
description: Use when writing or running tests for Yeralti Judge.
---

- Cases are listed in docs/04-testing.md. Test behaviour, not implementation.
- Pure logic: table-driven vitest. Queue and limits: real Postgres, never a mock.
- Never weaken or delete a failing test to get green; report it.
- Never run attack files outside the sandbox.
