# Security components — branch `cyber`

## Layout

```text
sandbox/run_code.sh                 fail-closed unshare/chroot + cgroup v2 runner
sandbox/tests/test_run_code.sh      isolated-VM integration checks
similarity/fingerprint.py           normalized BLAKE2b k-grams + Jaccard JSON
apis/external_apis.py               environment-only API clients
apis/check_apis.py                  safe connectivity smoke check
security_f2.py                      authentication and rate-limit helpers
security_f4.py                      HMAC, CSV, and response-header controls
security_f5.py                      CSRF and production-readiness checks
zip_validator_f3.py                 ZIP-slip and reference-solution validation
tests/test_security_components.py   consolidated offline security tests
tests/run_all.sh                    one command for unit and sandbox checks
.env.example                        empty secret placeholders
SECURITY.md                         setup and limitations
```

## Current sandbox behavior

The runner now **does not run contestant commands unless every prerequisite is met**: trusted root-owned `SANDBOX_ROOT`, writable delegated cgroup v2 with `cpu`, `memory`, and `pids`, and successful user/mount/PID/network namespace, mount, and chroot preflights. Failure returns `STATUS: Security Blocked` (126). It removes inherited environment variables (including API credentials), makes the rootfs read-only inside the mount namespace, overlays only a bounded per-run tmpfs scratch directory, isolates network/PID/user namespaces, applies wall-time/file-size limits, and sets cgroup v2 memory/swap/CPU/process limits. Before execution it drops all Linux capabilities and sets `no_new_privs` using util-linux `setpriv`, so contestant code cannot remount the rootfs writable or regain privileges. Per-run cgroups are killed and removed on exit. Normal output from the submitted process is preserved; no command runs if setup fails.

Statuses: `AC` (0), `TLE` (124), `MLE` (125; detected from the cgroup OOM counter), `Runtime Error (exit N)` (original nonzero exit), `Security Blocked` (126). Timeouts requiring forced SIGKILL may resemble OOM; the runner checks `memory.events` to distinguish an OOM kill when possible.

### Preparing a trusted Debian/Ubuntu rootfs on Simafri

Do this **on the server after SSH access is available**, as an administrator. First identify the server release and architecture; choose matching repositories/packages rather than blindly copying the example suite:

```sh
cat /etc/os-release
uname -m
sudo apt-get update
sudo apt-get install -y debootstrap
```

For a Debian Bookworm **amd64** server, a minimal C/C++ and Python example is:

```sh
ROOTFS=/srv/yeraltijudge/rootfs
sudo install -d -o root -g root -m 0755 "$ROOTFS"
sudo debootstrap --arch=amd64 --variant=minbase \
  --include=bash,coreutils,python3,python3-minimal,g++,libstdc++6,util-linux \\
  bookworm "$ROOTFS" https://deb.debian.org/debian
sudo install -d -o root -g root -m 1777 "$ROOTFS/tmp"
sudo chroot "$ROOTFS" /bin/sh -c 'test -x /bin/sh && test -x /usr/bin/python3 && test -x /usr/bin/g++ && test -x /usr/bin/setpriv'
```

Replace `bookworm` and `amd64` with the matching server release and architecture. Choose only runtimes/languages the Judge will actually allow; add those packages to the include list. Pin repository snapshots/package versions for reproducible builds. Build/update the rootfs as an administrator; don't run `apt` inside contestant jobs. Keep it out of Git and backups/logs that are broadly accessible. The runner requires the root directory owned by UID 0, not writable by group/other, and `/tmp` writable by the judge service. It remounts the rootfs read-only for each run and overlays `/tmp` with a size-limited tmpfs. Don't add bind mounts of the host's `/`, `/proc`, `/sys`, `/dev`, home directories, or secrets.

### Delegated cgroup v2

The Linux host must use cgroup v2, and the Judge service must receive a **delegated writable subtree** with `cpu`, `memory`, and `pids` controllers enabled and `cgroup.kill` available (Linux 5.14+). Configure this through the server's service manager/admin; don't chmod or modify the global cgroup tree casually. For systemd, the service administrator typically needs `Delegate=cpu memory pids` on the Judge service, then must verify the service's delegated cgroup path and its `cgroup.controllers`, `cgroup.subtree_control`, and writable child-controller files. Set `SANDBOX_CGROUP_ROOT` to that delegated directory only; don't point it at `/sys/fs/cgroup` unless the service manager explicitly delegated that exact directory. The runner creates and removes a unique child cgroup for each invocation. If controller files cannot be created/written, it refuses execution.

After provisioning, set these variables in the Judge service configuration (not a committed `.env`):

```sh
SANDBOX_ROOT=/srv/yeraltijudge/rootfs
SANDBOX_CGROUP_ROOT=/path/to/the/delegated/judge-cgroup
```

Never test an untrusted submission on the host or in the rootfs build environment. First verify fail-closed behavior, then use a disposable VM and a purpose-built test rootfs. Run:

```sh
bash -n sandbox/run_code.sh sandbox/tests/test_run_code.sh
bash tests/run_all.sh
SANDBOX_ROOT=/srv/yeraltijudge/rootfs \
SANDBOX_CGROUP_ROOT=/path/to/the/delegated/judge-cgroup \
  sandbox/tests/test_run_code.sh
```

A simple execution after all prerequisites are configured:

```sh
SANDBOX_ROOT=/srv/yeraltijudge/rootfs \
SANDBOX_CGROUP_ROOT=/path/to/the/delegated/judge-cgroup \
  sandbox/run_code.sh --time 2 --memory-mb 128 --pids 32 --file-mb 8 -- /bin/sh -c 'echo ok'
```

The integration tests must be run on the actual Simafri kernel/configuration (or an equivalent disposable VM). Until then, this is a hardened fail-closed starting point, **not a claim that an untested production Judge is secure**. Additional defense-in-depth for production includes a dedicated unprivileged service account, seccomp allowlist, read-only rootfs lifecycle, compiler execution inside the same isolation boundary, resource tests against the actual supported language runtimes, and review of the server's kernel/systemd delegation settings.

## Similarity detection

`python3 similarity/fingerprint.py submission-a.cpp submission-b.cpp --k 5 --min-tokens 20` emits JSON with eligibility, normalized token counts, fingerprint counts, and Jaccard score. Ineligible comparisons return `similarity: null`; treat the result as a screening signal only, not proof of plagiarism.

Run all local checks with `bash tests/run_all.sh`. This runs the offline unit
tests and the sandbox fail-closed/integration checks. The full sandbox checks
require a disposable Linux VM with a prepared rootfs and delegated cgroup.

## API secrets

Copy `.env.example` locally or inject secrets from the deployment secret manager. The API code reads `ABLITERATOR_API_KEY` and `SERPAPI_API_KEY` only from `os.environ`; it doesn't return or log credential values or API response bodies. `python3 apis/check_apis.py` makes real requests; SerpApi's Google query may consume a search credit. SerpApi documents the key in a query parameter, so HTTPS and query-string redaction in upstream/proxy logs are required. Avoid shell tracing and URL logging.

## Branch and review

Security changes belong on `cyber`, not `main`. Review with
`git diff main...cyber`; only merge via a reviewed pull request. Rootfs and
credentials must never be committed.
