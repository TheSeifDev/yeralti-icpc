# Yeraltı Judge

Yeraltı Judge is an online programming-judge project in development. This repository currently contains a Next.js starter interface and a set of security components being prepared for the judging service.

> **Project status:** The repository is not yet a complete, production-ready online judge. The submission pipeline, compiler orchestration, verdict comparison, and production deployment still need integration.

## Project components

- **Web interface:** Next.js App Router, React, TypeScript, and Tailwind CSS.
- **Execution isolation:** A Linux runner with user, mount, PID, and network namespaces; a read-only root filesystem; bounded temporary storage; and per-run cgroup v2 limits. It fails closed when its host prerequisites are missing.
- **Similarity fingerprints:** Source normalization, BLAKE2b k-gram fingerprints, and Jaccard scoring with a minimum-token eligibility check.
- **External API clients:** Abliterator.ai and SerpApi credentials are read from environment variables. The clients do not print or return secret values.

The security implementation and its host setup requirements are documented in [SECURITY.md](SECURITY.md).

## Requirements

- Node.js and npm for the web interface.
- Python 3 for similarity tooling and unit tests.
- Linux with `unshare`, GNU `timeout`, `chroot`, `mount`, and util-linux `setpriv` for sandbox integration.
- A trusted minimal root filesystem and a delegated cgroup v2 subtree before the runner can execute submissions.

The sandbox runner intentionally refuses to execute code until its required isolation controls are available. See [the sandbox setup guide](SECURITY.md#preparing-a-trusted-debianubuntu-rootfs-on-simafri) before configuring a judging host.

## Run the web interface

```bash
npm ci
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) in a browser.

Available project scripts:

```bash
npm run dev      # Start the local development server
npm run lint     # Run ESLint
npm run build    # Build the production web application
npm run start    # Start the production server after building
```

## Run the tests

Run the Python unit tests and shell syntax checks from the repository root:

```bash
python3 -m unittest discover -s tests -v
bash -n sandbox/run_code.sh sandbox/tests/test_run_code.sh
sandbox/tests/test_run_code.sh
```

Without `SANDBOX_ROOT` and `SANDBOX_CGROUP_ROOT`, the integration script checks that the runner fails closed. Full namespace, filesystem, network, timeout, and cgroup tests require a disposable Linux VM with both prerequisites configured. Do not test untrusted submissions directly on a development host.

Compare two source files with the fingerprint utility:

```bash
python3 similarity/fingerprint.py submission-a.cpp submission-b.cpp \
  --k 5 --min-tokens 20
```

The output is JSON. Submissions below the token threshold are marked ineligible and receive a `null` similarity score. A similarity score is a review signal, not a plagiarism finding.

## Configure API credentials

Copy `.env.example` for local reference, then provide real values through an untracked local environment file or a deployment secret manager. Do not commit credentials.

```bash
export ABLITERATOR_API_KEY="your-local-key"
export SERPAPI_API_KEY="your-local-key"
python3 apis/check_apis.py
```

The connectivity check makes real requests. The SerpApi query may consume a search credit. Avoid shell tracing and URL logging. SerpApi sends its key in a query parameter, so HTTPS and query-string redaction in proxy logs are required.

## Work on the security branch

The security work is maintained on `caybr` until it is reviewed for merging:

```bash
git fetch origin
git switch caybr
git pull --ff-only
```

Keep root filesystems, API credentials, local `.env` files, and runtime artifacts out of Git. Review changes and run the relevant tests before opening a pull request.

## Repository layout

```text
app/                         Next.js application
components/                  Shared interface components
sandbox/run_code.sh           Fail-closed Linux execution runner
sandbox/tests/                Sandbox integration checks
similarity/fingerprint.py     Source fingerprinting utility
apis/                         External API clients and smoke check
tests/                        Offline Python unit tests
SECURITY.md                   Sandbox and secrets setup guide
```
