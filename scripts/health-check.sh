#!/usr/bin/env bash
set -euo pipefail

BASE_URL="${1:-http://127.0.0.1:3000}"
curl -sf "${BASE_URL}/api/admin/health" | grep -q '"ok"'
echo "Health check OK: ${BASE_URL}/api/admin/health"
