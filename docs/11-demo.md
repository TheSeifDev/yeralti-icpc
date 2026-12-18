# Demo plan (3–5 minutes)

1. State the problem (30 seconds).
2. The organizer adds a problem and validates it with a reference solution.
3. A team submits code; show the status updating live.
4. Submit 100 solutions and show the queue shrinking.
5. Submit an infinite loop; show TLE while other work continues.
6. Show similar submissions with an explanation, without flagging independent solutions.
7. Close with current limitations and the development plan.

## Judging criteria

| Criterion | Weight | Evidence |
|---|---:|---|
| Impact | 30% | Problem faced by ICPC clubs |
| Architecture and code | 25% | Queue, leases, and tests |
| UI/UX | 20% | Live status and clear standings |
| Security | 15% | Results of attack tests |
| Presentation | 10% | Clear demo flow |

## Suggested answers

- **Why not DOMjudge?** DOMjudge is mature and well-tested. This project targets a simpler setup with explainable similarity review.
- **Do you detect AI use?** No.
- **What if a similarity alert is wrong?** There is no automatic penalty. Teams can respond, and the decision is logged.
- **How many submissions can it handle?** Report only the measured load-test result.
