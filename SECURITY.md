# Security components (feature branch `caybr`)

## Proposed layout

```text
sandbox/run_code.sh                fail-closed unshare/chroot runner
sandbox/tests/test_run_code.sh     disposable-VM integration checks
similarity/fingerprint.py          normalizer, BLAKE2b k-grams, Jaccard JSON
apis/external_apis.py              environment-only API clients
apis/check_apis.py                 credential-safe connectivity smoke check
tests/test_security_components.py  offline unit tests
.env.example                       empty secret placeholders
SECURITY.md                        setup and limitations
```

## Sandbox setup and run

`run_code.sh` expects Linux `unshare`, GNU `timeout`, `bash`, and a **trusted minimal root filesystem** prepared separately. Set `SANDBOX_ROOT=/srv/yeraltijudge/rootfs`; it must contain `/bin/sh`, the submitted runtime/compiler and its required libraries, and an empty writable `/tmp`. Do not use `/` as the rootfs and do not bind-mount host paths into it. Provision rootfs offline from pinned packages, as a dedicated operator, and keep it outside Git. This script deliberately refuses to execute if the rootfs is missing. The service account must be able to create/remove run directories under its `tmp`.

Example: `SANDBOX_ROOT=/srv/yeraltijudge/rootfs sandbox/run_code.sh --time 2 --memory-mb 128 --pids 32 --file-mb 8 -- /bin/sh -c 'echo ok'`.

Output is a one-line status: `AC`, `TLE` (124), `MLE` (125), `Runtime Error (original exit status)`, or `Security Blocked` (126). The limits map to wall time, virtual address space, process count and per-file size. The tests require a disposable Linux VM and a prepared rootfs: `SANDBOX_ROOT=/path/to/rootfs sandbox/tests/test_run_code.sh`. Without one, they only verify fail-closed behavior.

**Production hardening still required:** `ulimit -u` may be per-UID rather than a true per-job PID cap, memory enforcement via `ulimit -v` is not a substitute for cgroup v2 `memory.max`, and a process forcibly killed after timeout escalation can be indistinguishable from an OOM kill (exit 137). Before processing untrusted submissions on Simafri, run each invocation under dedicated UID + cgroup v2 CPU/memory/pids limits, add seccomp (deny mount/ptrace/socket and other unnecessary syscalls), ensure rootfs is read-only except isolated scratch, and validate namespace availability. This starter does not claim a hardened production sandbox by itself.

## Similarity detection

`python3 similarity/fingerprint.py submission-a.cpp submission-b.cpp --k 5 --min-tokens 20` emits JSON with eligibility, normalized token counts, fingerprint counts and Jaccard score. Ineligible comparisons return `similarity: null`; do not treat short-code similarity as plagiarism. This is a screening signal only and needs human review. Normalization is intentionally language-agnostic and conservative; tune the keyword set/tokenizer for each supported language.

Offline tests: `python3 -m unittest discover -s tests -v`.

## API secrets and smoke checks

Copy `.env.example` to an untracked local `.env` or inject environment variables through the deployment secret manager. The Python code reads only `os.environ[ABLITERATOR_API_KEY]` and `os.environ[SERPAPI_API_KEY]`; it never prints response bodies or credentials. Run `python3 apis/check_apis.py` after setting keys. This performs a real request: Abliterator checks `/v1/models`; SerpApi executes one small Google query, which can consume a search credit. SerpApi documents its key in a query parameter, so HTTPS is enforced; upstream/proxy access logs must be configured not to record query strings. Avoid shell `set -x`, request URL logging, and tracing in production.

## Branch / review / push

The implementation lives on `caybr` based on `main`; do not merge directly to `main`. Review with `git diff main...caybr`, run unit and shell tests, scan staged files for secrets, then push only the feature branch: `git push -u origin caybr`. Open a pull request to `main` after review; credentials and rootfs are never part of that PR.
