---
name: judge-similarity
description: Use for tokenizing, winnowing, scoring, alerts and the review screen.
---

- Follow docs/02-logic.md. Pure functions with line ranges kept.
- No external LLM, no code leaves the server.
- An alert needs a written reason and highlighted ranges. Wording: "needs review".
- Report measured catches and false flags; never claim accuracy that was not measured.
