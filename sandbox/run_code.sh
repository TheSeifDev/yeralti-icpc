#!/usr/bin/env bash
set -euo pipefail

if [[ $# -lt 1 ]]; then
  echo "Usage: $0 <code_file.py> [input_file] [time_limit_sec]" >&2
  exit 2
fi

CODE_FILE="$1"
INPUT_FILE="${2:-}"
TIME_LIMIT="${3:-2}"

if [[ ! -f "$CODE_FILE" ]]; then
  echo "Code file not found: $CODE_FILE" >&2
  exit 2
fi

STAGE_DIR="$(mktemp -d /dev/shm/yeralti_stage_XXXXXX)"
cleanup() {
  rm -rf "$STAGE_DIR"
}
trap cleanup EXIT

cp "$CODE_FILE" "$STAGE_DIR/solution.py"
chmod 444 "$STAGE_DIR/solution.py"

if [[ -n "$INPUT_FILE" && -f "$INPUT_FILE" ]]; then
  cp "$INPUT_FILE" "$STAGE_DIR/input.txt"
  chmod 444 "$STAGE_DIR/input.txt"
else
  : > "$STAGE_DIR/input.txt"
fi

unshare --user --map-root-user --net --pid --fork --mount bash -c "
  mount -t tmpfs -o size=32m,nosuid,nodev,noexec tmpfs /tmp
  mount -t proc proc /proc
  mkdir -p /tmp/box
  cp '$STAGE_DIR/solution.py' /tmp/box/solution.py
  cp '$STAGE_DIR/input.txt' /tmp/box/input.txt
  cd /tmp/box
  ulimit -v 262144 -u 20 -f 1024
  timeout -k 1 '${TIME_LIMIT}s' python3 /tmp/box/solution.py < /tmp/box/input.txt
"
