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
- Two systemd services: `yeralti-web`, `yeralti-worker`, both `Restart=always`, non-root.
- No domain? Caddy can serve `<server-ip>.sslip.io` with HTTPS.
- Deploy script: `scripts/deploy.sh` (pull artifact → migrate → restart) so a fresh VPS takes one command.
