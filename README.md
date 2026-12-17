# Yeraltı ICPC — Cyber Security Branch

This branch contains security-only components for the project. The application UI,
Next.js site, and general programming code remain on `main`.

## Contents

- `sandbox/`: fail-closed isolated code runner and integration checks
- `attacks/`: disposable security attack tests for the sandbox
- `similarity/`: source similarity fingerprinting
- `apis/`: secret-safe provider connectivity checks
- `security_f2.py`: authentication and rate-limit security helpers
- `tests/`: offline security tests
- `SECURITY.md`: security setup and limitations

Do not run attack scripts against production systems. Use a disposable VM/rootfs.
