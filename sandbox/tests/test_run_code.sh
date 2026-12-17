#!/usr/bin/env bash
# Lightweight checks; run in an isolated disposable VM with unshare enabled.
set -euo pipefail
HERE=$(cd "$(dirname "$0")/../.." && pwd)
RUNNER="$HERE/sandbox/run_code.sh"
ROOTFS=${SANDBOX_ROOT:-}
if [[ -z "$ROOTFS" || ! -x "$ROOTFS/bin/sh" ]]; then
  echo 'SKIP: Set SANDBOX_ROOT to a trusted minimal rootfs containing /bin/sh and /bin/cat.'
  echo '      This environment has not supplied a rootfs; fail-closed behavior is tested instead.'
  set +e
  output=$("$RUNNER" -- /bin/true 2>&1); rc=$?
  set -e
  [[ $rc -eq 126 && "$output" == *'Security Blocked'* ]] || { echo 'FAIL: expected fail-closed result'; exit 1; }
  echo 'PASS: fail-closed when no rootfs is configured'
  exit 0
fi
run_expect() {
  local expected="$1"; shift
  local out rc
  set +e; out=$("$RUNNER" "$@" 2>&1); rc=$?; set -e
  [[ "$out" == *"STATUS: $expected"* ]] || { printf 'FAIL expected=%s rc=%s output=%s\n' "$expected" "$rc" "$out"; exit 1; }
  echo "PASS: $expected"
}
# Empty network namespace: network-dependent access must fail (no host network).
run_expect 'Runtime Error' -- /bin/sh -c 'echo >/dev/tcp/1.1.1.1/53'
# A host-only marker must not be visible inside the chroot.
marker=host-only-yeraltijudge-$$
touch "/tmp/$marker"
trap 'rm -f "/tmp/$marker"' EXIT
run_expect 'Runtime Error' -- /bin/sh -c "test -e /tmp/$marker"
rm -f "/tmp/$marker"
trap - EXIT
# Wall-clock timeout.
run_expect 'TLE' --time 1 -- /bin/sh -c 'while :; do :; done'
# Process limit; fork bomb is intentionally bounded to low process count.
run_expect 'Runtime Error' --pids 8 -- /bin/sh -c 'for i in 1 2 3 4 5 6 7 8 9 10; do /bin/sh -c true & done; wait'
echo 'All sandbox checks passed.'
