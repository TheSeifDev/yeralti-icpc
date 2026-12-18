import { readFile } from "node:fs/promises";
import pino, { type Logger } from "pino";
import { REAPER_INTERVAL_MS } from "@/config";
import { closeDb, getSql } from "@/server/db/client";
import { compareOutput } from "@/server/judge/compare";
import { decideRunVerdict } from "@/server/judge/verdict";
import { notify } from "@/server/notify/n8n";
import { analyzeSubmission } from "@/server/similarity/index";
import type { Language } from "@/shared/schemas";
import {
  claimNextSubmission,
  completeSubmission,
  heartbeatLease,
  markRunning,
  markSystemError,
  reapExpiredLeases,
  recordValidationResult,
  touchWorkerHeartbeat,
  type ClaimedSubmission,
  type SubmissionCompletionRef,
} from "./queue";
import {
  compile,
  runTestInFreshBox,
  sandboxMode,
  SandboxError,
  type SandboxLimits,
} from "./sandbox";
import { resolveTestPath } from "./test-paths";

interface ProblemSpecRow {
  id: string;
  time_ms: number;
  memory_kb: number;
  output_kb: number;
  tests_version: number;
}

interface TestFileRow {
  ord: number;
  input_path: string;
  output_path: string;
}

interface ResolvedTestFile {
  ord: number;
  inputPath: string;
  outputPath: string;
}

const logger: Logger = pino({ level: process.env.LOG_LEVEL ?? "info" });
const WORKER_ID = process.env.WORKER_ID?.trim() || "worker-1";
const POLL_INTERVAL_MS = Number.parseInt(process.env.WORKER_POLL_MS ?? "500", 10) || 500;
const HEARTBEAT_INTERVAL_MS = 5000;

let shuttingDown = false;
let reaperRunning = false;
let currentSubmissionId: string | null = null;

function errorName(error: unknown): string {
  return error instanceof Error ? error.name : "unknown";
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function failSystem(
  job: ClaimedSubmission,
  testsVersion: number | null,
  log: Logger,
): Promise<void> {
  const failed = await markSystemError(job.id, job.attempt);
  if (!failed) {
    log.warn({ submissionId: job.id }, "discarded stale system_error write");
    return;
  }
  if (failed.kind === "validation" && testsVersion !== null) {
    await recordValidationResult(failed.problemId, testsVersion, false).catch((error: unknown) => {
      log.error({ problemId: failed.problemId, errorName: errorName(error) }, "validation update failed");
    });
  }
  void notify("system_error", {
    submissionId: failed.id,
    problemId: failed.problemId,
    teamId: failed.teamId,
  }).catch(() => {});
}

async function handleCompletion(
  completed: SubmissionCompletionRef | null,
  testsVersion: number,
  passed: boolean,
  log: Logger,
): Promise<void> {
  if (!completed) return;
  if (completed.kind === "validation") {
    await recordValidationResult(completed.problemId, testsVersion, passed).catch(
      (error: unknown) => {
        log.error(
          { problemId: completed.problemId, errorName: errorName(error) },
          "validation update failed",
        );
      },
    );
    return;
  }
  if (passed) {
    void analyzeSubmission(completed.id).catch((error: unknown) => {
      log.warn(
        { submissionId: completed.id, errorName: errorName(error) },
        "similarity analysis failed",
      );
    });
  }
}

async function judgeSubmission(job: ClaimedSubmission, log: Logger): Promise<void> {
  const sql = getSql();
  const problemRows = await sql<ProblemSpecRow[]>`
    SELECT id, time_ms, memory_kb, output_kb, tests_version
    FROM problems
    WHERE id = ${job.problemId}
    LIMIT 1
  `;
  const problem = problemRows[0];
  if (!problem) {
    log.error({ submissionId: job.id, problemId: job.problemId }, "problem missing for submission");
    await failSystem(job, null, log);
    return;
  }
  const testsVersion = problem.tests_version;
  if (testsVersion <= 0) {
    log.error({ submissionId: job.id, problemId: job.problemId }, "problem has no test version");
    await failSystem(job, testsVersion, log);
    return;
  }
  const testRows = await sql<TestFileRow[]>`
    SELECT ord, input_path, output_path
    FROM test_cases
    WHERE problem_id = ${job.problemId} AND version = ${testsVersion}
    ORDER BY ord ASC
  `;
  if (testRows.length === 0) {
    log.error({ submissionId: job.id, problemId: job.problemId }, "problem has no test cases");
    await failSystem(job, testsVersion, log);
    return;
  }
  const dataDir = process.env.DATA_DIR;
  if (!dataDir) {
    log.error({ submissionId: job.id }, "DATA_DIR is not set");
    await failSystem(job, testsVersion, log);
    return;
  }
  const testFiles: ResolvedTestFile[] = [];
  for (const row of testRows) {
    const inputPath = resolveTestPath(dataDir, row.input_path);
    const outputPath = resolveTestPath(dataDir, row.output_path);
    if (!inputPath || !outputPath) {
      log.error({ submissionId: job.id, problemId: job.problemId }, "unsafe test file path");
      await failSystem(job, testsVersion, log);
      return;
    }
    testFiles.push({ ord: row.ord, inputPath, outputPath });
  }

  const limits: SandboxLimits = {
    timeMs: problem.time_ms,
    memoryKb: problem.memory_kb,
    outputKb: problem.output_kb,
  };

  try {
    const compiled = await compile(job.language, job.code, limits);
    if (compiled.systemError) {
      log.error({ submissionId: job.id }, "compile system error");
      await failSystem(job, testsVersion, log);
      return;
    }
    if (!compiled.ok || !compiled.artifact) {
      const completed = await completeSubmission({
        id: job.id,
        attempt: job.attempt,
        verdict: "CE",
        failedTest: null,
        timeMs: null,
        memoryKb: null,
        compileLog: (compiled.compileLog || "Compilation failed").slice(0, 64 * 1024),
      });
      await handleCompletion(completed, testsVersion, false, log);
      if (completed) log.info({ submissionId: job.id, verdict: "CE" }, "submission judged");
      return;
    }

    if (!(await markRunning(job.id, job.attempt))) return;

    let maxTimeMs = 0;
    let maxMemoryKb = 0;
    for (const testFile of testFiles) {
      if (!(await heartbeatLease(job.id, job.attempt))) return;
      const result = await runTestInFreshBox(
        job.language as Language,
        compiled.artifact,
        testFile.inputPath,
        limits,
      );
      if (!(await heartbeatLease(job.id, job.attempt))) return;
      maxTimeMs = Math.max(maxTimeMs, result.timeMs);
      maxMemoryKb = Math.max(maxMemoryKb, result.memoryKb);

      let decision;
      if (result.outputLimitExceeded) {
        decision = { kind: "done" as const, verdict: "RTE" as const };
      } else {
        const expected = await readFile(testFile.outputPath, "utf8");
        decision = decideRunVerdict(result, () =>
          compareOutput(result.stdout.toString("utf8"), expected),
        );
      }

      if (decision.kind === "system_error") {
        log.error({ submissionId: job.id, reason: decision.reason }, "sandbox system error");
        await failSystem(job, testsVersion, log);
        return;
      }
      if (decision.verdict !== "AC") {
        const completed = await completeSubmission({
          id: job.id,
          attempt: job.attempt,
          verdict: decision.verdict,
          failedTest: testFile.ord,
          timeMs: result.timeMs,
          memoryKb: result.memoryKb,
          compileLog: compiled.compileLog || null,
        });
        await handleCompletion(completed, testsVersion, false, log);
        if (completed) {
          log.info(
            { submissionId: job.id, verdict: decision.verdict, failedTest: testFile.ord },
            "submission judged",
          );
        }
        return;
      }
    }

    const completed = await completeSubmission({
      id: job.id,
      attempt: job.attempt,
      verdict: "AC",
      failedTest: null,
      timeMs: maxTimeMs,
      memoryKb: maxMemoryKb,
      compileLog: compiled.compileLog || null,
    });
    await handleCompletion(completed, testsVersion, true, log);
    if (completed) log.info({ submissionId: job.id, verdict: "AC" }, "submission judged");
  } catch (error) {
    log.error(
      {
        submissionId: job.id,
        reason: error instanceof SandboxError ? error.code : errorName(error),
      },
      "judging failed",
    );
    await failSystem(job, testsVersion, log);
  }
}

async function runReaper(): Promise<void> {
  if (reaperRunning || shuttingDown) return;
  reaperRunning = true;
  try {
    const result = await reapExpiredLeases();
    for (const id of result.requeued) {
      logger.warn({ submissionId: id }, "lease expired, requeued");
    }
    for (const failed of result.failed) {
      logger.error({ submissionId: failed.id }, "lease expired, system_error");
      void notify("system_error", {
        submissionId: failed.id,
        problemId: failed.problemId,
        teamId: failed.teamId,
      }).catch(() => {});
    }
  } catch (error) {
    logger.error({ errorName: errorName(error) }, "reaper failed");
  } finally {
    reaperRunning = false;
  }
}

async function main(): Promise<void> {
  const mode = sandboxMode();
  logger.info({ workerId: WORKER_ID, mode }, "worker starting");

  const onSignal = (signal: NodeJS.Signals) => {
    if (shuttingDown) return;
    shuttingDown = true;
    logger.info({ signal }, "worker shutting down after current job");
  };
  process.on("SIGTERM", () => onSignal("SIGTERM"));
  process.on("SIGINT", () => onSignal("SIGINT"));

  let heartbeatInFlight = false;
  const beat = async () => {
    if (heartbeatInFlight) return;
    heartbeatInFlight = true;
    try {
      await touchWorkerHeartbeat(WORKER_ID, currentSubmissionId);
    } catch (error) {
      logger.warn({ errorName: errorName(error) }, "worker heartbeat failed");
    } finally {
      heartbeatInFlight = false;
    }
  };

  await beat();
  const heartbeatTimer = setInterval(() => {
    void beat();
  }, HEARTBEAT_INTERVAL_MS);
  const reaperTimer = setInterval(() => {
    void runReaper();
  }, REAPER_INTERVAL_MS);

  try {
    while (!shuttingDown) {
      let job: ClaimedSubmission | null = null;
      try {
        job = await claimNextSubmission();
      } catch (error) {
        logger.error({ errorName: errorName(error) }, "claim failed");
        await sleep(POLL_INTERVAL_MS);
        continue;
      }
      if (!job) {
        await sleep(POLL_INTERVAL_MS);
        continue;
      }
      currentSubmissionId = job.id;
      logger.info({ submissionId: job.id, kind: job.kind }, "claimed submission");
      try {
        await judgeSubmission(job, logger);
      } catch (error) {
        logger.error(
          { submissionId: job.id, errorName: errorName(error) },
          "unexpected worker error",
        );
        try {
          await failSystem(job, null, logger);
        } catch (failError) {
          logger.error(
            { submissionId: job.id, errorName: errorName(failError) },
            "failed to mark system_error",
          );
        }
      } finally {
        currentSubmissionId = null;
      }
    }
  } finally {
    clearInterval(heartbeatTimer);
    clearInterval(reaperTimer);
    await touchWorkerHeartbeat(WORKER_ID, null).catch(() => {});
    await closeDb().catch(() => {});
    logger.info({ workerId: WORKER_ID }, "worker stopped");
  }
}

main().catch((error: unknown) => {
  logger.error({ errorName: errorName(error) }, "worker failed to start");
  process.exitCode = 1;
});
