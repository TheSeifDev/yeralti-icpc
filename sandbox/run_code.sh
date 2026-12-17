#!/usr/bin/env bash
# Fail-closed Linux runner. Requires unshare + a prebuilt, trusted minimal chroot.
set -uo pipefail

usage() { echo 'Usage: sandbox/run_code.sh [--time SECONDS] [--memory-mb MB] [--pids COUNT] [--file-mb MB] -- COMMAND [ARG...]' >&2; }
TIME_LIMIT=2
MEMORY_MB=128
PIDS=32
FILE_MB=8
while (($#)); do
  case "$1" in
    --time) TIME_LIMIT="${2:-}"; shift 2 ;;
    --memory-mb) MEMORY_MB="${2:-}"; shift 2 ;;
    --pids) PIDS="${2:-}"; shift 2 ;;
    --file-mb) FILE_MB="${2:-}"; shift 2 ;;
    --) shift; break ;;
    *) usage; exit 2 ;;
  esac
done
(($#)) || { usage; exit 2; }
for n in "$TIME_LIMIT" "$MEMORY_MB" "$PIDS" "$FILE_MB"; do
  [[ "$n" =~ ^[1-9][0-9]*$ ]] || { echo 'STATUS: Security Blocked (invalid limit)' ; exit 126; }
done
command -v unshare >/dev/null && command -v timeout >/dev/null || { echo 'STATUS: Security Blocked (missing unshare/timeout)'; exit 126; }
[[ -n "${SANDBOX_ROOT:-}" && -d "$SANDBOX_ROOT" && -x "$SANDBOX_ROOT" ]] || { echo 'STATUS: Security Blocked (SANDBOX_ROOT must point to a trusted minimal rootfs)' ; exit 126; }
ROOT=$(cd -- "$SANDBOX_ROOT" && pwd -P)
[[ "$ROOT" != / ]] || { echo 'STATUS: Security Blocked (refusing host rootfs)' ; exit 126; }
# Per-run directory lives inside rootfs so chroot cannot see host temporary files.
BASE="$ROOT/tmp"
mkdir -p -- "$BASE" || { echo 'STATUS: Security Blocked (cannot create isolated work area)'; exit 126; }
WORK=$(mktemp -d "$BASE/contest.XXXXXXXX") || { echo 'STATUS: Security Blocked (cannot create work area)'; exit 126; }
cleanup() { rm -rf -- "$WORK"; }
trap cleanup EXIT HUP INT TERM

# Do not execute if namespace creation or chroot fails. Network namespace is isolated;
# PID namespace is reaped by unshare; user/mount namespaces avoid host privileges.
set +e
unshare --user --map-root-user --mount --pid --fork --net --ipc --uts \
  timeout --signal=TERM --kill-after=1s "${TIME_LIMIT}s" \
  bash -c '
    set -eu
    ROOT="$1"; WORK="$2"; MEM="$3"; PIDS="$4"; FILE="$5"; shift 5
    mount --make-rprivate / 2>/dev/null || exit 125
    # chroot requires a deliberately provisioned rootfs; no host paths are bind-mounted.
    chroot "$ROOT" /bin/sh -c '\''
      set -eu
      ulimit -v "$1"; ulimit -u "$2"; ulimit -f "$3"; ulimit -c 0
      cd /tmp/"${4##*/}"
      shift 4
      exec "$@"
    '\'' sh "$((MEM * 1024))" "$PIDS" "$((FILE * 1024))" "$WORK" "$@"
  ' _ "$ROOT" "$WORK" "$MEMORY_MB" "$PIDS" "$FILE_MB" "$@"
rc=$?
set -e
case "$rc" in
  0) echo 'STATUS: AC'; exit 0 ;;
  124) echo 'STATUS: TLE'; exit 124 ;;
  137) echo 'STATUS: MLE'; exit 125 ;;
  125|126) echo 'STATUS: Security Blocked'; exit 126 ;;
  *) echo "STATUS: Runtime Error (exit $rc)"; exit "$rc" ;;
esac
