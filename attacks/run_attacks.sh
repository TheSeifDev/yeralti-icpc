#!/usr/bin/env bash
set -u

RUNNER="${1:-./sandbox/run_code.sh}"

if [[ ! -x "$RUNNER" ]]; then
  echo "Runner not executable: $RUNNER"
  exit 1
fi

for atk in ./attacks/ATK-*.py; do
  name="$(basename "$atk")"
  echo "=== Running $name ==="
  out=$( "$RUNNER" "$atk" 2>&1 )
  rc=$?
  echo "Exit code: $rc"
  if [[ -n "$out" ]]; then
    echo "$out" | head -n 10
  fi
  echo
done
