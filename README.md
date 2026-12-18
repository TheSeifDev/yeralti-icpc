# Yeraltı Judge

Yeraltı Judge is an online programming-judge project in development. This repository contains a Next.js starter interface, project specifications, and security components prepared for the judging service.

> **Project status:** This is not yet a complete, production-ready online judge. The submission pipeline, compiler orchestration, verdict comparison, and production deployment still need integration.

## Project components

- **Web interface:** Next.js App Router, React, TypeScript, and Tailwind CSS.
- **Execution isolation:** A Linux runner with user, mount, PID, and network namespaces; a read-only root filesystem; bounded temporary storage; and per-run cgroup v2 limits. It fails closed when host prerequisites are missing.
- **Similarity fingerprints:** Source normalization, BLAKE2b k-gram fingerprints, and Jaccard scoring with a minimum-token eligibility check.
- **External API clients:** Abliterator.ai and SerpApi credentials are read from environment variables. The clients do not print or return secret values.

## Project documentation

| Document | Purpose |
|---|---|
| [Decisions](docs/00-decisions.md) | Product, architecture, and scope decisions |
| [Architecture](docs/01-architecture.md) | Proposed services, folders, libraries, database, and live updates |
| [Core logic](docs/02-logic.md) | Queue, verdicts, scoreboard, and similarity behavior |
| [Security](docs/03-security.md) | Threat model, controls, authentication, and release checklist |
| [Testing](docs/04-testing.md) | Test plan and acceptance criteria |
| [Code standards](docs/05-clean-code.md) | Implementation and review conventions |
| [Implementation plan](docs/06-implementation-plan.md) | Work plan by day |
| [Tasks and owners](docs/07-tasks.md) | Team responsibilities and task dependencies |
| [Deployment](docs/08-deploy.md) | Server setup and deployment notes |
| [Agent skills](docs/09-skills.md) | Local and external agent skills |
| [API contracts](docs/10-api.md) | Planned API routes and contracts |
| [Demo plan](docs/11-demo.md) | Demo flow and judging criteria |

The security components and their host requirements are documented in [SECURITY.md](SECURITY.md).

## Requirements

- Node.js 24 and pnpm (via Corepack) for the web interface.
- Python 3 for similarity tooling and unit tests.
- Linux with `unshare`, GNU `timeout`, `chroot`, `mount`, and util-linux `setpriv` for sandbox integration.
- A trusted minimal root filesystem and a delegated cgroup v2 subtree before the runner can execute submissions.

The sandbox runner intentionally refuses to execute code until its isolation controls are available. Read [SECURITY.md](SECURITY.md) before configuring a judging host.

## Run the web interface

```bash
corepack enable pnpm
pnpm install
pnpm dev
```

Open [http://localhost:3000](http://localhost:3000) in a browser.

Available project scripts:

```bash
pnpm dev         # Start the local development server
pnpm lint        # Run ESLint
pnpm check       # TypeScript, ESLint, and Vitest
pnpm build       # Build the production web application
pnpm start       # Start the production server after building
pnpm db:migrate  # Apply Drizzle migrations (configured in S3)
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

The output is JSON. Submissions below the token threshold are marked ineligible and receive a `null` similarity score. Similarity is a review signal, not a plagiarism finding.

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
src/app/                     Next.js application (App Router)
src/components/              Shared interface components
src/server/                  Server-only auth, services, similarity, notify
src/config.ts                Shared limits and timing constants
sandbox/run_code.sh          Fail-closed Linux execution runner
sandbox/tests/               Sandbox integration checks
similarity/fingerprint.py    Source fingerprinting utility
apis/                        External API clients and smoke check
tests/                       Offline Python unit tests
docs/                        Project specifications and team planning
SECURITY.md                  Sandbox and secrets setup guide
```
