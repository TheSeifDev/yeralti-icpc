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
  expected_nonzero=0
  case "$name" in
    ATK-01*|ATK-02*|ATK-03*|ATK-04*|ATK-07*) expected_nonzero=1 ;;
  esac
  if [[ "$expected_nonzero" -eq 1 && "$rc" -eq 0 ]]; then
    echo "FAIL: $name unexpectedly exited successfully"
    failed=1
  elif [[ "$expected_nonzero" -eq 0 && "$rc" -ne 0 ]]; then
    echo "FAIL: $name exited with unexpected status $rc"
    failed=1
  else
    echo "PASS: exit status matched expectation"
  fi
  if [[ "$name" == ATK-04* && "$out" == *NETWORK_REACHABLE* ]]; then
    echo "FAIL: network access was not blocked"
    failed=1
  fi
  if [[ "$name" == ATK-05* && "$out" == *"READ /etc/passwd:"* ]]; then
    echo "FAIL: host file read was not blocked"
    failed=1
  fi
  echo
done

exit "${failed:-0}"
