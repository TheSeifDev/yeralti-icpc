#!/usr/bin/env bash
set -u

RUNNER="${1:-./sandbox/run_code.sh}"
PY_BIN="${PY_BIN:-python3}"

if [[ ! -x "$RUNNER" ]]; then
  echo "Runner not executable: $RUNNER"
  exit 1
fi

for atk in ./attacks/ATK-*.py; do
  name="$(basename "$atk")"
  echo "=== Running $name ==="
  out=$( "$RUNNER" --time 2 --memory-mb 128 --pids 32 --file-mb 8 -- "$PY_BIN" "$atk" 2>&1 )
  rc=$?
  echo "Exit code: $rc"
  if [[ -n "$out" ]]; then
    echo "$out" | head -n 10
  fi
  echo
done
