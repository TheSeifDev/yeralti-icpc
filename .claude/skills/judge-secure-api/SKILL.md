---
name: judge-secure-api
description: Use when adding or changing a route handler, server action or service that reads or writes data.
---

Order: requireRole() -> Zod parse (size limits on every string) -> ownership inside the DB query -> service -> explicit response DTO (never return a DB row).
- Not yours = 404. Check Origin on mutations. Rate limit login and submit.
- Time comes from the server. Audit organizer changes.
- Add a test with the wrong role and with another team's id.
