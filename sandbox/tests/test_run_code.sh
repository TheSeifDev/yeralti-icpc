#!/usr/bin/env bash
# Integration checks must run on a disposable Linux VM with a prepared rootfs + delegated cgroup.
set -euo pipefail
HERE=$(cd "$(dirname "$0")/../.." && pwd)
RUNNER="$HERE/sandbox/run_code.sh"
ROOTFS=${SANDBOX_ROOT:-}
CGROOT=${SANDBOX_CGROUP_ROOT:-}
if [[ -z "$ROOTFS" || ! -x "$ROOTFS/bin/sh" || -z "$CGROOT" ]]; then
  echo 'SKIP: Configure SANDBOX_ROOT and a delegated SANDBOX_CGROUP_ROOT first.'
  set +e
  output=$(env -u SANDBOX_ROOT -u SANDBOX_CGROUP_ROOT "$RUNNER" -- /bin/true 2>&1); rc=$?
  set -e
  [[ $rc -eq 126 && "$output" == *'STATUS: Security Blocked'* ]] || { echo 'FAIL: expected fail-closed result'; exit 1; }
  echo 'PASS: fail-closed when sandbox prerequisites are absent'
  exit 0
fi
run_expect() {
  local expected="$1"; shift
  local out rc
  set +e; out=$("$RUNNER" "$@" 2>&1); rc=$?; set -e
  [[ "$out" == *"STATUS: $expected"* ]] || { printf 'FAIL expected=%s rc=%s output=%s\n' "$expected" "$rc" "$out"; exit 1; }
  echo "PASS: $expected"
}
# No network namespace route: a network request must fail.
run_expect 'Runtime Error' -- /bin/sh -c 'echo >/dev/tcp/1.1.1.1/53'
# A unique host-only file must not be visible through chroot.
marker=host-only-yeraltijudge-$$
touch "/tmp/$marker"
trap 'rm -f "/tmp/$marker"' EXIT
run_expect 'Runtime Error' -- /bin/sh -c "test -e /tmp/$marker"
rm -f "/tmp/$marker"
trap - EXIT
# Host API credentials are scrubbed before entering contestant process tree.
SECRET_CANARY=must-not-cross-boundary; export SECRET_CANARY
run_expect 'AC' -- /bin/sh -c 'test -z "${SECRET_CANARY:-}"'
unset SECRET_CANARY
# Wall-clock timeout and per-job PID cgroup cap.
run_expect 'TLE' --time 1 -- /bin/sh -c 'while :; do :; done'
run_expect 'Runtime Error' --pids 8 -- /bin/sh -c 'for i in 1 2 3 4 5 6 7 8 9 10; do /bin/sh -c true & done; wait'
echo 'All sandbox checks passed.'
