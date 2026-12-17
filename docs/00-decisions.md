# Project decisions

## 1. Use PostgreSQL on the server, not Firebase

- The worker needs Linux isolation through `isolate`. Firebase does not provide the required execution environment.
- Cloud Functions require the Blaze plan and a payment method.
- A fair queue needs transactions and `FOR UPDATE SKIP LOCKED`.
- Simafri provides a VPS with 1 vCPU, 2 GB RAM, and root access. Keep the application services on that host for the MVP.

## 2. Use the Next.js API instead of FastAPI

A single TypeScript stack allows shared types. The team noted that Python code may already have been started. If it exists, this choice means rewriting it. Decide before implementation proceeds and avoid switching later.

The judge worker must be a separate process, not a Next.js route. Judging can take longer than a web request should remain open.

## 3. Limit GSAP and Lenis to the landing page

Smooth scrolling can interfere with the code editor and reduce performance on problem and scoreboard pages. Use CSS transitions on those pages.

## 4. Resolve gaps in the original product plan

| Gap | Decision |
|---|---|
| Contestants may reply, but notifications are described as organizer-only | The organizer selects **Request clarification**. The team receives a neutral message, sees only its own code, and can reply. |
| No verdict exists for output overflow | Return RTE with the reason `output limit`. |
| No tie-break rule | Rank by problems solved, then lower penalty, then earlier time of the final accepted submission. |
| Output comparison is undefined | Ignore trailing whitespace and blank lines at the end. Multiple-valid-answer and floating-point problems are out of scope; state this clearly. |
| Scoreboard freeze behavior is undefined | After the freeze, show `?` for new submissions to other teams. Each team can still see its own result. |
| Duplicate submission from double-clicking | Require an `idempotencyKey` for every submission. |

## 5. Use credits only where they support the product

| Service | Decision |
|---|---|
| Simafri | Required for the server. |
| n8n Cloud | Optional for Telegram notifications; keep it outside the server and critical path. |
| Hackviser | Optional security training for Salsabil. |
| ClouDNS | Optional if the team owns a domain. It provides DNS, not a domain registration. |
| Memgraph | Stretch goal only. RAM is limited, and PostgreSQL is sufficient for the MVP. |
| Browserless | Optional; local Playwright is sufficient. |
| SerpApi, Tin, Abliterator | Not required by the product. Abliterator quota appears to be exhausted, according to the team's message. |

Confirm the hackathon rules: do sponsor tools earn points, and is there a restriction on code written before the event?

## 6. AI in the product

No LLM decides whether a contestant cheated. Contestant code is not sent to an external service. Similarity detection is algorithmic and explainable.
