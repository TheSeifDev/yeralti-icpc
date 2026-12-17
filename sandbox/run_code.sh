#!/usr/bin/env bash
# Fail-closed Linux runner: user/mount/PID/network namespaces, read-only chroot,
# per-run tmpfs, and a delegated cgroup v2. No execution without all controls.
set -uo pipefail

usage() { echo 'Usage: sandbox/run_code.sh [--time SEC] [--memory-mb MB] [--pids COUNT] [--file-mb MB] -- COMMAND [ARG...]' >&2; }
TIME_LIMIT=2
MEMORY_MB=128
PIDS=32
FILE_MB=8
while (($#)); do
  case "$1" in
    --time) [[ $# -ge 2 ]] || { usage; exit 2; }; TIME_LIMIT="$2"; shift 2 ;;
    --memory-mb) [[ $# -ge 2 ]] || { usage; exit 2; }; MEMORY_MB="$2"; shift 2 ;;
    --pids) [[ $# -ge 2 ]] || { usage; exit 2; }; PIDS="$2"; shift 2 ;;
    --file-mb) [[ $# -ge 2 ]] || { usage; exit 2; }; FILE_MB="$2"; shift 2 ;;
    --) shift; break ;;
    *) usage; exit 2 ;;
  esac
done
(($#)) || { usage; exit 2; }
[[ "$TIME_LIMIT" =~ ^[1-9][0-9]*$ && "$MEMORY_MB" =~ ^[1-9][0-9]*$ && "$PIDS" =~ ^[1-9][0-9]*$ && "$FILE_MB" =~ ^[1-9][0-9]*$ ]] || { echo 'STATUS: Security Blocked (invalid limits)'; exit 126; }
((TIME_LIMIT <= 60 && MEMORY_MB >= 16 && MEMORY_MB <= 4096 && PIDS <= 256 && FILE_MB <= 256)) || { echo 'STATUS: Security Blocked (limits outside policy)'; exit 126; }
for bin in unshare timeout chroot mount mktemp realpath stat env; do
  command -v "$bin" >/dev/null 2>&1 || { echo "STATUS: Security Blocked (missing $bin)"; exit 126; }
done

[[ -n "${SANDBOX_ROOT:-}" && -d "$SANDBOX_ROOT" && ! -L "$SANDBOX_ROOT" ]] || { echo 'STATUS: Security Blocked (SANDBOX_ROOT missing or symlink)'; exit 126; }
[[ -n "${SANDBOX_CGROUP_ROOT:-}" && -d "$SANDBOX_CGROUP_ROOT" && ! -L "$SANDBOX_CGROUP_ROOT" ]] || { echo 'STATUS: Security Blocked (SANDBOX_CGROUP_ROOT must be a delegated cgroup v2 directory)'; exit 126; }
ROOT=$(realpath -e -- "$SANDBOX_ROOT") || { echo 'STATUS: Security Blocked (invalid rootfs)'; exit 126; }
CGROOT=$(realpath -e -- "$SANDBOX_CGROUP_ROOT") || { echo 'STATUS: Security Blocked (invalid cgroup root)'; exit 126; }
[[ "$ROOT" != / && -x "$ROOT/bin/sh" && -x "$ROOT/usr/bin/setpriv" && -d "$ROOT/tmp" && ! -L "$ROOT/tmp" ]] || { echo 'STATUS: Security Blocked (rootfs incomplete or unsafe; bash/sh + util-linux setpriv required)'; exit 126; }
[[ "$(stat -c %u "$ROOT")" == 0 ]] || { echo 'STATUS: Security Blocked (rootfs must be owned by root)'; exit 126; }
root_mode=$(stat -c %a "$ROOT")
(( (8#$root_mode & 0022) == 0 )) || { echo 'STATUS: Security Blocked (rootfs writable by group/other)'; exit 126; }
[[ -w "$ROOT/tmp" ]] || { echo 'STATUS: Security Blocked (rootfs /tmp must be writable by judge service)'; exit 126; }
for ctl in cpu memory pids; do
  grep -qw "$ctl" "$CGROOT/cgroup.controllers" 2>/dev/null || { echo "STATUS: Security Blocked (cgroup v2 controller unavailable: $ctl)"; exit 126; }
  grep -qw "$ctl" "$CGROOT/cgroup.subtree_control" 2>/dev/null || { echo "STATUS: Security Blocked (enable delegated cgroup controller: $ctl)"; exit 126; }
done

# The rootfs itself must be trusted and kept outside the repository.
WORK=$(mktemp -d "$ROOT/tmp/judge.XXXXXXXX") || { echo 'STATUS: Security Blocked (cannot create scratch mountpoint)'; exit 126; }
CGROUP=$(mktemp -d "$CGROOT/yeraltijudge.XXXXXXXX") || { rmdir "$WORK" 2>/dev/null || true; echo 'STATUS: Security Blocked (cannot create delegated cgroup)'; exit 126; }
READY_FILE=$(mktemp /tmp/yeraltijudge-ready.XXXXXXXX) || { echo 'STATUS: Security Blocked (cannot create readiness marker)'; exit 126; }
cleanup() {
  if [[ -n "${CGROUP:-}" && -d "$CGROUP" ]]; then
    [[ -w "$CGROUP/cgroup.kill" ]] && echo 1 > "$CGROUP/cgroup.kill" 2>/dev/null || true
    for _ in {1..30}; do
      [[ -r "$CGROUP/cgroup.events" ]] && grep -q '^populated 0$' "$CGROUP/cgroup.events" && break
      sleep 0.1
    done
    rmdir "$CGROUP" 2>/dev/null || true
  fi
  [[ -n "${WORK:-}" && -d "$WORK" ]] && rmdir "$WORK" 2>/dev/null || true
  [[ -n "${READY_FILE:-}" ]] && rm -f -- "$READY_FILE"
}
trap cleanup EXIT
trap 'exit 130' HUP INT TERM

if ! printf '%s\n' "$((MEMORY_MB * 1024 * 1024))" > "$CGROUP/memory.max" ||
   ! printf '%s\n' 0 > "$CGROUP/memory.swap.max" 2>/dev/null ||
   ! printf '%s\n' "$PIDS" > "$CGROUP/pids.max" ||
   ! printf '%s\n' '100000 100000' > "$CGROUP/cpu.max"; then
  echo 'STATUS: Security Blocked (cannot configure cgroup limits)'; exit 126
fi
[[ -w "$CGROUP/cgroup.kill" && -w "$CGROUP/cgroup.procs" ]] || { echo 'STATUS: Security Blocked (cgroup.kill/cgroup.procs unavailable)'; exit 126; }

# Preflight namespace creation and chroot before touching candidate code.
if ! env -i PATH=/usr/sbin:/usr/bin:/sbin:/bin LANG=C \
  unshare --user --map-root-user --mount --pid --fork --net --ipc --uts \
  bash -c 'mount --make-rprivate / && chroot "$1" /bin/sh -c true && chroot "$1" /usr/bin/setpriv --version >/dev/null' _ "$ROOT" >/dev/null 2>&1; then
  echo 'STATUS: Security Blocked (required namespaces, mount, or chroot unavailable)'; exit 126
fi

# Sanitize inherited host environment: no API keys, credentials, or service config reach contestant code.
set +e
env -i PATH=/usr/sbin:/usr/bin:/sbin:/bin LANG=C \
  unshare --user --map-root-user --mount --pid --fork --net --ipc --uts \
  bash -c '
    set -eu
    ROOT="$1"; WORK="$2"; CGROUP="$3"; MEM="$4"; PIDS="$5"; FILE="$6"; TIME="$7"; READY="$8"; shift 8
    printf "%s\\n" "$$" > "$CGROUP/cgroup.procs" || exit 125
    mount --make-rprivate / || exit 125
    mount --bind "$ROOT" "$ROOT" || exit 125
    mount -o remount,bind,ro "$ROOT" || exit 125
    mount -t tmpfs -o "size=${MEM}m,nosuid,nodev,mode=700" tmpfs "$WORK" || exit 125
    printf ready > "$READY" || exit 125
    timeout --signal=TERM --kill-after=1s "${TIME}s" chroot "$ROOT" /bin/sh -c '\''
      set -eu
      ulimit -v "$1" && ulimit -f "$2" && ulimit -c 0 || exit 125
      cd /tmp/"${3##*/}"
      shift 3
      exec /usr/bin/setpriv --no-new-privs --bounding-set=-all --inh-caps=-all --ambient-caps=-all -- "$@"
    '\'' sh "$((MEM * 1024))" "$((FILE * 1024))" "$WORK" "$@"
  ' _ "$ROOT" "$WORK" "$CGROUP" "$MEMORY_MB" "$PIDS" "$FILE_MB" "$TIME_LIMIT" "$READY_FILE" "$@"

rc=$?
set -e
if [[ "$(cat "$READY_FILE" 2>/dev/null)" != ready ]]; then
  echo 'STATUS: Security Blocked (namespace or filesystem isolation failed)'; exit 126
fi
case "$rc" in
  0) echo 'STATUS: AC'; exit 0 ;;
  124) echo 'STATUS: TLE'; exit 124 ;;
  137)
    # cgroup v2 OOM event is the best signal; timeout escalation can also produce 137.
    if [[ -r "$CGROUP/memory.events" ]] && awk '$1 == "oom_kill" && $2 > 0 { found=1 } END { exit !found }' "$CGROUP/memory.events"; then
      echo 'STATUS: MLE'; exit 125
    fi
    echo 'STATUS: TLE'; exit 124 ;;
  *) echo "STATUS: Runtime Error (exit $rc)"; exit "$rc" ;;
esac
