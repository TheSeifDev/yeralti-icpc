# Security (owner: سلسبيل، مع سيف على الـ sandbox)

## Threats and controls
| Threat | Control | Test |
|---|---|---|
| Code reads files / tests / .env | isolate, no extra `--dir`, expected output never enters box, `.env` mode 600 owned by the app user | ATK-01 |
| Network access | isolate default (never `--share-net`) | ATK-02 |
| Fork bomb | `--cg --processes=1` (compile: 50) | ATK-03 |
| Infinite loop / sleep | `--time` + `--wall-time` | ATK-04 |
| Memory bomb | `--cg-mem` | ATK-05 |
| Output / disk flood | `--fsize`, cap bytes read back | ATK-06 |
| Compile bomb (huge include / templates) | compile inside isolate with time, memory, size limits | ATK-07 |
| IDOR (read another team's code) | ownership in the service query, not in UI | INT-AUTH |
| Brute force login | 5 tries / 5 min per username+IP, same error message | INT-LOGIN |
| XSS in code, names, compile log, statement | React escaping; Markdown without raw HTML (react-markdown + rehype-sanitize) | E2E |
| CSRF | SameSite=Lax cookie + check `Origin` on mutations | INT-CSRF |
| Zip slip / zip bomb | reject `..`, absolute paths, symlinks; max 200 files, 50 MB uncompressed | UNIT-ZIP |
| CSV injection on export | prefix `= + - @` cells with `'` | UNIT-CSV |
| SQL injection | Drizzle parameters only | review |
| Forged n8n webhook | HMAC header + timestamp; payload has IDs only, no code | UNIT-HMAC |

## Auth
- Argon2id. Random 32-byte session token; store SHA-256 of it. Cookie: HttpOnly, Secure, SameSite=Lax, expires after the contest day.
- Imported passwords are generated randomly, shown once to the organizer.
- `requireRole()` in every handler and server action. `proxy.ts` is not the security layer.

## Server
SSH keys only · ufw allow 22, 80, 443 · Postgres on localhost · app and worker run as non-root users · unattended security updates · daily `pg_dump` copied off the server.

## Privacy
Store code, time, verdict only. No camera, no screen recording. Show contestants a notice with the retention period. Alerts: organizers only.

## Release checklist
- [ ] All ATK tests produce the expected verdict and the server stays responsive
- [ ] `git log -p` has no secrets; `.env` ignored
- [ ] `pnpm audit --prod` reviewed
- [ ] `FAKE_SANDBOX` unset; app refuses to start with it in production
- [ ] Security headers (CSP, nosniff, frame-ancestors 'none')
- [ ] Restore from backup tried once
