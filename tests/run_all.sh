#!/usr/bin/env bash
set -euo pipefail

ROOT=$(cd "$(dirname "$0")/.." && pwd)
cd "$ROOT"

PYTHON_BIN="python3"
if [[ -x "$ROOT/venv/bin/python" ]]; then
  PYTHON_BIN="$ROOT/venv/bin/python"
fi

printf '%s\n' '== Python unit tests =='
ABLITERATOR_API_KEY="${ABLITERATOR_API_KEY:-test-key}" "$PYTHON_BIN" -m unittest discover -s tests -p 'test_*.py' -v

printf '%s\n' '== Shell syntax checks =='
bash -n sandbox/run_code.sh sandbox/tests/test_run_code.sh attacks/run_attacks.sh

printf '%s\n' '== Sandbox checks =='
bash sandbox/tests/test_run_code.sh

printf '%s\n' 'All cyber security checks passed.'
