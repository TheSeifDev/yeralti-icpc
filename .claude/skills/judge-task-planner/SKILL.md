---
name: judge-task-planner
description: Use before starting any Yeralti Judge task or feature, to plan it before writing code.
---

1. Find the task ID in docs/07-tasks.md and its dependencies; stop if one is missing.
2. Search the repo for existing helpers, schemas and components.
3. Send the plan block from AGENTS.md. List unknowns as questions; do not invent.
4. Wait for approval. Then implement only the listed files.
5. Run `pnpm check`; report what passed, what failed, what was not run.
