#!/usr/bin/env bash
set -euo pipefail

BASE_URL="${1:-http://127.0.0.1:3000}"
CURL_ARGS=(-sf)
if [[ -n "${HEALTH_COOKIE:-}" ]]; then
  CURL_ARGS+=(-H "Cookie: ${HEALTH_COOKIE}")
fi
if [[ -n "${HEALTH_DEV_TEAM:-}" && -n "${HEALTH_DEV_ROLE:-}" ]]; then
  CURL_ARGS+=(-H "x-dev-team: ${HEALTH_DEV_TEAM}" -H "x-dev-role: ${HEALTH_DEV_ROLE}")
fi

body="$(curl "${CURL_ARGS[@]}" "${BASE_URL}/api/admin/health")"
if grep -q '"status":"ok"' <<<"${body}"; then
  echo "Health check OK: ${BASE_URL}/api/admin/health"
else
  echo "Health check not OK: ${body}" >&2
  exit 1
fi
