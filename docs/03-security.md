# Security (owner: Salsabil; Saif supports the sandbox)

This document describes the planned product threat model. The current fail-closed Linux runner and its host setup requirements are documented in [`SECURITY.md`](../SECURITY.md).

## Threats and controls

| Threat | Control | Test |
|---|---|---|
| Code reads files, tests, or `.env` | `isolate`, no extra `--dir`, expected output never enters the sandbox, `.env` mode 600 and owned by the app user | ATK-01 |
| Network access | `isolate` default; never use `--share-net` | ATK-02 |
| Fork bomb | `--cg --processes=1` (compile limit: 50) | ATK-03 |
| Infinite loop or sleep | `--time` + `--wall-time` | ATK-04 |
| Memory bomb | `--cg-mem` | ATK-05 |
| Output or disk flood | `--fsize`; cap bytes read back | ATK-06 |
| Compile bomb (large includes or templates) | Compile inside `isolate` with time, memory, and file-size limits | ATK-07 |
| IDOR (read another team's code) | Check ownership in the service query, not in the UI | INT-AUTH |
| Brute-force login | Five attempts per five minutes per username and IP; return the same error message | INT-LOGIN |
| XSS in code, names, compile log, or statement | React escaping; render Markdown without raw HTML (`react-markdown` + `rehype-sanitize`) | E2E |
| CSRF | SameSite=Lax cookie + check `Origin` on mutations | INT-CSRF |
| ZIP slip or ZIP bomb | Reject `..`, absolute paths, and symlinks; limit to 200 files and 50 MB uncompressed | UNIT-ZIP |
| CSV injection on export | Prefix cells beginning with `=`, `+`, `-`, or `@` with `'` | UNIT-CSV |
| SQL injection | Use Drizzle parameterized queries only | Review |
| Forged n8n webhook | HMAC header + timestamp; payload contains IDs only, never code | UNIT-HMAC |

## Authentication

- Use Argon2id. Generate a random 32-byte session token and store its SHA-256 hash. Set the cookie to HttpOnly, Secure, and SameSite=Lax. Expire it after the contest day.
- Generate imported passwords randomly and show each password to the organizer once.
- Call `requireRole()` in every handler and server action. `proxy.ts` redirects are not an authorization control.

## Server

Use SSH keys only. Allow ports 22, 80, and 443 in UFW. Keep PostgreSQL bound to localhost. Run the app and worker as non-root users. Enable unattended security updates and copy a daily `pg_dump` off the server.

## Privacy

Store code, time, and verdict only. Do not use cameras or screen recording. Tell contestants how long their data will be retained. Similarity alerts are visible to organizers only.

## Release checklist

- [ ] All ATK tests produce the expected verdict, and the server remains responsive.
- [ ] `git log -p` contains no secrets; `.env` is ignored.
- [ ] Review `pnpm audit --prod`.
- [ ] `FAKE_SANDBOX` is unset; the app refuses to start with it in production.
- [ ] Security headers are set (CSP, `nosniff`, `frame-ancestors 'none'`).
- [ ] Test restoring from backup once.
