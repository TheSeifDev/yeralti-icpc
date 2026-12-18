# Server (Ubuntu 24.04) — verify every command against the official READMEs

```bash
# swap
fallocate -l 2G /swapfile && chmod 600 /swapfile && mkswap /swapfile && swapon /swapfile
echo '/swapfile none swap sw 0 0' >> /etc/fstab

apt update && apt install -y build-essential git pkg-config libcap-dev libsystemd-dev python3 postgresql ufw

# isolate (needs cgroup v2; see github.com/ioi/isolate for the packaged alternative)
stat -fc %T /sys/fs/cgroup     # expect: cgroup2fs
git clone https://github.com/ioi/isolate && cd isolate
make isolate isolate-cg-keeper && make install
# if the units were not installed, copy systemd/isolate.* to /etc/systemd/system
systemctl daemon-reload && systemctl enable --now isolate
isolate-check-environment

# smoke test
isolate --cg --box-id=0 --init
isolate --cg --box-id=0 --run -- /bin/echo ok
isolate --cg --box-id=0 --cleanup
```

## App
- Node LTS + pnpm, Caddy from its official repo.
- Build in CI/locally with `output: "standalone"`, copy `.next/standalone`, `.next/static`, `public`. Native packages (argon2) must be built for Linux x64: build in CI on Ubuntu, not on Windows/Mac.
- Two systemd services: `yeralti-web`, `yeralti-worker`, both `Restart=always`, non-root. Templates live in `scripts/yeralti-web.service` and `scripts/yeralti-worker.service`; copy them to `/etc/systemd/system/`, adjust paths/user, create `/etc/yeralti/env` (mode 600) with `DATABASE_URL`, `DATA_DIR`, `SESSION_SECRET`, `N8N_WEBHOOK_URL`, etc., then `systemctl daemon-reload && systemctl enable --now yeralti-web yeralti-worker`. Never put secrets in the repository or logs. Never set `FAKE_SANDBOX=1` in production.
- HTTPS reverse proxy: `scripts/Caddyfile` proxies to `127.0.0.1:3000` with streaming flush enabled for SSE. Set `YERALTI_DOMAIN` to your domain, or use `<server-ip>.sslip.io` when there is no domain.
- Deploy script: `APP_DIR=/srv/yeralti/app scripts/deploy.sh /path/to/release` syncs the artifact, runs `pnpm db:migrate` as the service user, restarts both services, and prints their status. Migrations must run before the restarted worker starts claiming submissions.
- Health check: `GET /api/admin/health` requires an organizer session. Run `HEALTH_COOKIE="session=..." scripts/health-check.sh http://127.0.0.1:3000` on the host (or pass `HEALTH_DEV_TEAM`/`HEALTH_DEV_ROLE` only against a non-production dev instance). `status` is `ok` only when the worker heartbeat is fresh and the oldest queued wait is ≤ 60 s.

## Load test

With the web app, worker, and Postgres running (and `FAKE_SANDBOX=1` on a staging worker if no real isolate is available), run:

```bash
BASE_URL=http://127.0.0.1:3000 LOAD_TEAM_IDS="<uuid>,<uuid>" LOAD_TOTAL=40 LOAD_CONCURRENCY=8 pnpm load
```

Optional env: `PROBLEM_ID` (otherwise the first published problem is used), `LOAD_COOKIE` for a real session cookie, `LOAD_LANGUAGE=cpp|python`, `LOAD_CODE` or `LOAD_CODE_FILE`, `JUDGE_TIMEOUT_MS`. The runner reports accepted/rejected counts, duplicates (same submission id returned twice), judged/lost counts, verdicts, and submit latency p50/p95, and exits non-zero when no submission was accepted or any submission was lost/duplicated. Record the measured output in the team log for S8.
