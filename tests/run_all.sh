#!/usr/bin/env bash
set -euo pipefail

ROOT=$(cd "$(dirname "$0")/.." && pwd)
cd "$ROOT"

printf '%s\n' '== Python unit tests =='
python3 -m unittest discover -s tests -p 'test_*.py' -v

printf '%s\n' '== Shell syntax checks =='
bash -n sandbox/run_code.sh sandbox/tests/test_run_code.sh attacks/run_attacks.sh

printf '%s\n' '== Sandbox checks =='
bash sandbox/tests/test_run_code.sh

printf '%s\n' 'All cyber security checks passed.'
