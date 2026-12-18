import { readFile } from "node:fs/promises";

interface SubmitOutcome {
  index: number;
  accepted: boolean;
  submissionId: string | null;
  status: number | null;
  code: string | null;
  latencyMs: number;
}

interface PollOutcome {
  index: number;
  judged: boolean;
  verdict: string | null;
  status: string | null;
}

interface ProblemList {
  items?: Array<{ id?: string }>;
}

interface CreateResponse {
  id?: string;
  error?: { code?: string; message?: string };
}

interface DetailResponse {
  submission?: { status?: string; verdict?: string | null };
  error?: { code?: string; message?: string };
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function percentile(values: number[], p: number): number {
  if (values.length === 0) return 0;
  const sorted = [...values].sort((a, b) => a - b);
  const index = Math.min(sorted.length - 1, Math.ceil((p / 100) * sorted.length) - 1);
  return sorted[Math.max(0, index)];
}

function envInt(name: string, fallback: number): number {
  const raw = process.env[name];
  if (!raw) return fallback;
  const parsed = Number.parseInt(raw, 10);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : fallback;
}

const BASE_URL = (process.env.BASE_URL ?? "http://127.0.0.1:3000").replace(/\/+$/, "");
const TOTAL = envInt("LOAD_TOTAL", 40);
const CONCURRENCY = Math.min(envInt("LOAD_CONCURRENCY", 8), TOTAL);
const JUDGE_TIMEOUT_MS = envInt("JUDGE_TIMEOUT_MS", 60_000);
const POLL_INTERVAL_MS = envInt("POLL_INTERVAL_MS", 500);
const LANGUAGE = process.env.LOAD_LANGUAGE === "python" ? "python" : "cpp";
const COOKIE = process.env.LOAD_COOKIE ?? "";
const DEV_TEAM_IDS = (process.env.LOAD_TEAM_IDS ?? process.env.LOAD_TEAM_ID ?? "")
  .split(",")
  .map((value) => value.trim())
  .filter(Boolean);
const IDEMPOTENCY_PREFIX = process.env.LOAD_IDEMPOTENCY_PREFIX ?? `load-${Date.now().toString(36)}`;
const DEFAULT_CPP_CODE = "#include <cstdio>\nint main(){return 0;}\n";
const DEFAULT_PYTHON_CODE = "print('ok')\n";

function baseHeaders(teamIndex = 0): Record<string, string> {
  const headers: Record<string, string> = { Accept: "application/json" };
  if (COOKIE) headers.Cookie = COOKIE;
  const teamId = DEV_TEAM_IDS.length > 0 ? DEV_TEAM_IDS[teamIndex % DEV_TEAM_IDS.length] : null;
  if (teamId) {
    headers["x-dev-team"] = teamId;
    headers["x-dev-role"] = "contestant";
  }
  return headers;
}

async function loadCode(): Promise<string> {
  const codeFile = process.env.LOAD_CODE_FILE;
  if (codeFile) return readFile(codeFile, "utf8");
  if (process.env.LOAD_CODE) return process.env.LOAD_CODE;
  return LANGUAGE === "cpp" ? DEFAULT_CPP_CODE : DEFAULT_PYTHON_CODE;
}

async function resolveProblemId(): Promise<string> {
  if (process.env.PROBLEM_ID) return process.env.PROBLEM_ID;
  const response = await fetch(`${BASE_URL}/api/problems`, {
    headers: baseHeaders(0),
    signal: AbortSignal.timeout(10_000),
  });
  if (!response.ok) {
    throw new Error(`GET /api/problems failed with ${response.status}`);
  }
  const body = (await response.json()) as ProblemList;
  const first = body.items?.[0]?.id;
  if (!first) throw new Error("No published problem found; set PROBLEM_ID explicitly.");
  return first;
}

async function submitOne(
  index: number,
  problemId: string,
  code: string,
): Promise<SubmitOutcome> {
  const startedAt = performance.now();
  try {
    const response = await fetch(`${BASE_URL}/api/submissions`, {
      method: "POST",
      headers: {
        ...baseHeaders(index),
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        problemId,
        language: LANGUAGE,
        code,
        idempotencyKey: `${IDEMPOTENCY_PREFIX}-${index}`,
      }),
      signal: AbortSignal.timeout(15_000),
    });
    const latencyMs = Math.round(performance.now() - startedAt);
    let body: CreateResponse | null = null;
    try {
      body = (await response.json()) as CreateResponse;
    } catch {
      body = null;
    }
    return {
      index,
      accepted: response.ok && typeof body?.id === "string",
      submissionId: typeof body?.id === "string" ? body.id : null,
      status: response.status,
      code: body?.error?.code ?? null,
      latencyMs,
    };
  } catch {
    return {
      index,
      accepted: false,
      submissionId: null,
      status: null,
      code: "NETWORK_ERROR",
      latencyMs: Math.round(performance.now() - startedAt),
    };
  }
}

async function pollOne(index: number, submissionId: string): Promise<PollOutcome> {
  const deadline = Date.now() + JUDGE_TIMEOUT_MS;
  let lastStatus: string | null = null;
  let lastVerdict: string | null = null;
  while (Date.now() < deadline) {
    try {
      const response = await fetch(
        `${BASE_URL}/api/submissions/${encodeURIComponent(submissionId)}`,
        {
          headers: baseHeaders(index),
          signal: AbortSignal.timeout(10_000),
        },
      );
      if (response.ok) {
        const body = (await response.json()) as DetailResponse;
        lastStatus = body.submission?.status ?? lastStatus;
        lastVerdict = body.submission?.verdict ?? null;
        if (lastStatus === "done" || lastStatus === "system_error") {
          return { index, judged: true, verdict: lastVerdict, status: lastStatus };
        }
      }
    } catch {
      // Transient network failure; keep polling until the deadline.
    }
    await sleep(POLL_INTERVAL_MS);
  }
  return { index, judged: false, verdict: lastVerdict, status: lastStatus };
}

async function main(): Promise<void> {
  const problemId = await resolveProblemId();
  const code = await loadCode();
  console.log(
    `Load test: base=${BASE_URL} problem=${problemId} language=${LANGUAGE} total=${TOTAL} concurrency=${CONCURRENCY}`,
  );
  if (DEV_TEAM_IDS.length === 0 && !COOKIE) {
    console.log("No LOAD_TEAM_IDS or LOAD_COOKIE set; requests rely on ambient/dev auth.");
  }

  const outcomes: SubmitOutcome[] = new Array(TOTAL);
  let nextIndex = 0;
  async function submitWorker() {
    while (true) {
      const index = nextIndex;
      nextIndex += 1;
      if (index >= TOTAL) return;
      outcomes[index] = await submitOne(index, problemId, code);
    }
  }
  await Promise.all(Array.from({ length: CONCURRENCY }, () => submitWorker()));

  const accepted = outcomes.filter((outcome) => outcome.accepted);
  const rejected = outcomes.filter((outcome) => !outcome.accepted);
  const rejectedByCode = new Map<string, number>();
  for (const outcome of rejected) {
    const key = outcome.code ?? `HTTP_${outcome.status ?? "ERR"}`;
    rejectedByCode.set(key, (rejectedByCode.get(key) ?? 0) + 1);
  }
  const uniqueIds = new Set(accepted.map((outcome) => outcome.submissionId));
  const duplicates = accepted.length - uniqueIds.size;

  const pollOutcomes = new Array<PollOutcome | null>(accepted.length).fill(null);
  let nextPoll = 0;
  async function pollWorker() {
    while (true) {
      const pollIndex = nextPoll;
      nextPoll += 1;
      if (pollIndex >= accepted.length) return;
      const outcome = accepted[pollIndex];
      if (outcome?.submissionId) {
        pollOutcomes[pollIndex] = await pollOne(outcome.index, outcome.submissionId);
      }
    }
  }
  await Promise.all(
    Array.from({ length: Math.min(CONCURRENCY, Math.max(1, accepted.length)) }, () =>
      pollWorker(),
    ),
  );

  const judged = pollOutcomes.filter((outcome) => outcome?.judged);
  const lost = accepted.length - judged.length;
  const verdicts = new Map<string, number>();
  for (const outcome of judged) {
    const key = outcome?.verdict ?? outcome?.status ?? "unknown";
    verdicts.set(key, (verdicts.get(key) ?? 0) + 1);
  }
  const latencies = outcomes.map((outcome) => outcome.latencyMs);

  console.log(`Accepted: ${accepted.length}, rejected: ${rejected.length}, duplicates: ${duplicates}`);
  if (rejectedByCode.size > 0) {
    console.log(
      `Rejections: ${[...rejectedByCode.entries()].map(([key, count]) => `${key}=${count}`).join(" ")}`,
    );
  }
  console.log(`Judged: ${judged.length}, lost: ${lost}`);
  if (verdicts.size > 0) {
    console.log(
      `Verdicts: ${[...verdicts.entries()].map(([key, count]) => `${key}=${count}`).join(" ")}`,
    );
  }
  console.log(
    `Submit latency: p50=${percentile(latencies, 50)}ms p95=${percentile(latencies, 95)}ms max=${Math.max(0, ...latencies)}ms`,
  );

  if (accepted.length === 0 || lost > 0 || duplicates > 0) {
    process.exitCode = 1;
  }
}

main().catch((error: unknown) => {
  console.error(error instanceof Error ? error.message : "Load test failed");
  process.exitCode = 1;
});
