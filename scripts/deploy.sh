#!/usr/bin/env bash
set -euo pipefail

# Deploy a built Yeralti Judge release: sync artifact -> migrate -> restart services.
# Usage: sudo APP_DIR=/srv/yeralti/app scripts/deploy.sh /path/to/release

APP_DIR="${APP_DIR:-/srv/yeralti/app}"
WEB_SERVICE="${WEB_SERVICE:-yeralti-web}"
WORKER_SERVICE="${WORKER_SERVICE:-yeralti-worker}"
SERVICE_USER="${SERVICE_USER:-yeralti}"
ARTIFACT_DIR="${1:-${ARTIFACT_DIR:-}}"

if [[ -z "${ARTIFACT_DIR}" ]]; then
  echo "Usage: $0 <artifact-dir>" >&2
  exit 1
fi

if [[ ! -d "${ARTIFACT_DIR}" ]]; then
  echo "Artifact directory not found: ${ARTIFACT_DIR}" >&2
  exit 1
fi

if [[ "$(realpath "${ARTIFACT_DIR}")" != "$(realpath -m "${APP_DIR}")" ]]; then
  echo "==> Syncing ${ARTIFACT_DIR} -> ${APP_DIR}"
  install -d -o "${SERVICE_USER}" -g "${SERVICE_USER}" "${APP_DIR}"
  rsync -a --delete --chown="${SERVICE_USER}:${SERVICE_USER}" "${ARTIFACT_DIR}/" "${APP_DIR}/"
fi

if [[ ! -f "${APP_DIR}/package.json" ]]; then
  echo "Missing ${APP_DIR}/package.json; is the artifact complete?" >&2
  exit 1
fi

echo "==> Running database migrations"
runuser -u "${SERVICE_USER}" -- bash -lc "cd '${APP_DIR}' && pnpm db:migrate"

echo "==> Restarting ${WEB_SERVICE} and ${WORKER_SERVICE}"
systemctl restart "${WEB_SERVICE}" "${WORKER_SERVICE}"
systemctl --no-pager --full status "${WEB_SERVICE}" "${WORKER_SERVICE}"
echo "Deploy complete."
