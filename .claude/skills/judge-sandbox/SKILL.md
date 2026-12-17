---
name: judge-sandbox
description: Use for anything under src/worker: isolate, compile, run, verdicts, queue and leases.
---

- Read docs/02-logic.md and 03-security.md first. Check flags with `isolate --help`; do not guess.
- execFile with arg array; never a shell; never --share-net; never mount app directories.
- --init / --cleanup around every test (try/finally). Read meta file for the verdict.
- All status writes guarded by attempt. Internal failure = system_error, never a team penalty.
- Any change here needs the ATK tests rerun on the server.
