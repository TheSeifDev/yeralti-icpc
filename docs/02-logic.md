# Logic

## Submission state
```mermaid
stateDiagram-v2
  [*] --> queued
  queued --> compiling
  compiling --> running
  compiling --> done: CE
  running --> done: verdict
  compiling --> queued: lease expired
  running --> queued: lease expired
  compiling --> system_error: attempts = 3
  running --> system_error: attempts = 3
```
Verdicts: `AC WA TLE MLE RTE CE`. `system_error` is a status, never a penalty.

## Creating a submission (one transaction)
1. Lock the team row: `SELECT ... FROM teams WHERE id=$1 FOR UPDATE` (stops two parallel requests passing the limits).
2. Contest running (server time), problem published, language allowed, code ≤ 64 KB.
3. Same idempotency key → return the existing submission.
4. Pending (queued/compiling/running) < 2, and ≥ 15 s since the last one for this problem.
5. Insert `queued`.

## Fair claim
```sql
SELECT s.id FROM submissions s
JOIN teams t ON t.id = s.team_id
WHERE s.status = 'queued'
ORDER BY t.last_served_at NULLS FIRST, s.created_at, s.id
LIMIT 1
FOR UPDATE OF s SKIP LOCKED;
```
Same transaction: `status='compiling'`, `attempt = attempt+1`, `lease_until = now()+60s`, update `teams.last_served_at`.

- Heartbeat: extend the lease after each test case.
- Reaper (every 15 s): expired lease → `queued`, or `system_error` if attempt ≥ 3.
- Every write: `... WHERE id=$id AND attempt=$attempt AND status IN ('compiling','running')`. Zero rows = stale worker; discard.

## Judging
| Language | Compile | Run |
|---|---|---|
| C++ | `g++ -O2 -std=c++17 -static -o main main.cpp` | `./main` |
| Python | `python3 -m py_compile main.py` | `python3 main.py` |

- Fresh box per test (a program must not leave state for the next test). Only the input enters the box.
- Stop at the first failing test.
- isolate meta → verdict, in this order: `status=XX` → system_error · `cg-oom-killed=1` → MLE · `status=TO` → TLE · `status=SG|RE` → RTE · else compare output → AC/WA.
- compare: split lines, `trimEnd` each, drop trailing empty lines, exact equality.

## Publishing a problem
Upload ZIP (`1.in/1.out ...`) → upload reference solution → judged through the same pipeline → publish only if AC on all tests. Changing tests bumps `tests_version` and requires re-validation. Rejudge = new attempt + audit entry.

## Scoreboard (pure function)
Input: contest, submissions ordered by `created_at`, viewer.
- Per team/problem: stop at the first AC.
- `penalty = floor((AC.created_at - starts_at)/60s) + 20 × rejected` where rejected ∈ {WA,TLE,MLE,RTE}.
- CE and system_error ignored. Unsolved problems add nothing.
- Sort: solved desc, penalty asc, last AC time asc, name.
- If an earlier submission of the same team/problem is still pending, show the cell as pending.
- Freeze: for other contestants, submissions with `created_at >= freeze_at` show "?" and don't count. Filter **on the server**.
- Clicking a cell shows the breakdown.

## Similarity
1. Parse with tree-sitter; drop comments; identifiers → `ID`, numbers → `NUM`, strings → `STR`; keep keywords and operators.
2. k-grams over tokens (start k=9), hash, winnow (window 4). Keep line ranges.
3. Remove template fingerprints; remove fingerprints present in >30% of teams (only when ≥10 teams solved).
4. Compare: same problem, same language, different teams.
5. Skip if < 20 fingerprints. `score = |A∩B| / min(|A|,|B|)`.
6. score ≥ threshold (tune on the sample) → alert with reason + matching line ranges. Submission time gap is shown as context only.

Alert: `open → explanation_requested → confirmed | rejected`. No automatic score change.
