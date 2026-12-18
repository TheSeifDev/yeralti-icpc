import { execFile } from "node:child_process";
import { mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import type { Language } from "@/shared/schemas";
import { LANGUAGE_CONFIG } from "./languages";

export const ISOLATE_BINARY = "isolate";

export interface SandboxLimits {
  timeMs: number;
  memoryKb: number;
  outputKb: number;
}

export interface CompileResult {
  ok: boolean;
  systemError: boolean;
  compileLog: string;
  artifact: Buffer | null;
}

export interface IsolateMeta {
  status: string;
  exitCode: number | null;
  timeMs: number;
  memoryKb: number;
  oomKilled: boolean;
  killed: boolean;
  message: string;
}

export interface RunResult extends IsolateMeta {
  stdout: Buffer;
  stderr: string;
  outputLimitExceeded: boolean;
}

export class SandboxError extends Error {
  readonly code: string;

  constructor(code: string, message?: string) {
    super(message ?? code);
    this.name = "SandboxError";
    this.code = code;
  }
}

const FAKE_COMPILE_TIME_LIMIT_MS = 10_000;
const COMPILE_MEMORY_FLOOR_KB = 512 * 1024;
const COMPILE_PROCESSES = 50;
const COMPILE_FSIZE_KB = 32 * 1024;
const RUN_FSIZE_FLOOR_KB = 64;

export function sandboxMode(): "isolate" | "fake" {
  if (process.env.FAKE_SANDBOX === "1") {
    if (process.env.NODE_ENV === "production") {
      throw new SandboxError(
        "FAKE_SANDBOX_FORBIDDEN",
        "FAKE_SANDBOX=1 is not allowed when NODE_ENV=production",
      );
    }
    return "fake";
  }
  return "isolate";
}

export function resolveBoxId(): string {
  const raw = process.env.ISOLATE_BOX_ID ?? "0";
  if (!/^\d{1,3}$/.test(raw)) {
    throw new SandboxError("INVALID_BOX_ID", "ISOLATE_BOX_ID must be 0-999");
  }
  return raw;
}

export function boxDir(boxId: string): string {
  const root = process.env.ISOLATE_BOX_ROOT ?? "/var/local/lib/isolate";
  return path.join(root, boxId, "box");
}

export function buildIsolateInitArgs(boxId: string): string[] {
  return ["--cg", `--box-id=${boxId}`, "--init"];
}

export function buildIsolateCleanupArgs(boxId: string): string[] {
  return ["--cg", `--box-id=${boxId}`, "--cleanup"];
}

export function buildIsolateRunArgs(input: {
  boxId: string;
  command: readonly string[];
  timeMs: number;
  memoryKb: number;
  processes: number;
  fsizeKb: number;
  metaPath: string;
}): string[] {
  const timeSeconds = Math.max(input.timeMs, 1) / 1000;
  const wallSeconds = timeSeconds + 1;
  return [
    "--cg",
    `--box-id=${input.boxId}`,
    `--processes=${input.processes}`,
    `--cg-mem=${input.memoryKb}`,
    `--time=${timeSeconds.toFixed(3)}`,
    `--wall-time=${wallSeconds.toFixed(3)}`,
    "--extra-time=0.5",
    `--fsize=${Math.max(input.fsizeKb, 1)}`,
    `--meta=${input.metaPath}`,
    "--run",
    "--",
    ...input.command,
  ];
}

export function parseIsolateMeta(text: string): IsolateMeta {
  const values = new Map<string, string>();
  for (const line of text.split(/\r?\n/)) {
    const separator = line.indexOf(":");
    if (separator <= 0) continue;
    values.set(line.slice(0, separator).trim(), line.slice(separator + 1).trim());
  }
  const status = values.get("status") ?? "XX";
  const exitRaw = values.get("exitcode");
  const exitCode = exitRaw !== undefined && /^-?\d+$/.test(exitRaw) ? Number(exitRaw) : null;
  const timeRaw = Number.parseFloat(values.get("time") ?? "0");
  const timeMs = Number.isFinite(timeRaw) ? Math.max(0, Math.round(timeRaw * 1000)) : 0;
  const memoryRaw = Number.parseFloat(values.get("max-rss") ?? values.get("cg-mem") ?? "0");
  const memoryKb = Number.isFinite(memoryRaw) ? Math.max(0, Math.round(memoryRaw)) : 0;
  return {
    status,
    exitCode,
    timeMs,
    memoryKb,
    oomKilled: values.get("cg-oom-killed") === "1",
    killed: values.get("killed") === "1",
    message: values.get("message") ?? "",
  };
}

interface ExecOutcome {
  stdout: Buffer;
  stderr: Buffer;
  error: (Error & { code?: string | number; killed?: boolean }) | null;
}

function toBuffer(value: string | Buffer): Buffer {
  return Buffer.isBuffer(value) ? value : Buffer.from(value);
}

function execIsolate(
  args: string[],
  options: { stdin?: Buffer; timeoutMs: number; maxBuffer: number },
): Promise<ExecOutcome> {
  return new Promise((resolve) => {
    const child = execFile(
      ISOLATE_BINARY,
      args,
      {
        encoding: "buffer",
        timeout: options.timeoutMs,
        maxBuffer: options.maxBuffer,
        killSignal: "SIGKILL",
      },
      (error, stdout, stderr) => {
        resolve({
          stdout: toBuffer(stdout),
          stderr: toBuffer(stderr),
          error: error as (Error & { code?: string | number; killed?: boolean }) | null,
        });
      },
    );
    if (options.stdin !== undefined) {
      child.stdin?.on("error", () => {});
      child.stdin?.end(options.stdin);
    }
  });
}

async function runWithMeta(
  buildArgs: (metaPath: string) => string[],
  options: { stdin?: Buffer; timeoutMs: number; maxBuffer: number },
): Promise<{ metaText: string; outcome: ExecOutcome }> {
  const metaDir = await mkdtemp(path.join(os.tmpdir(), "yeralti-meta-"));
  const metaPath = path.join(metaDir, "meta.txt");
  try {
    const outcome = await execIsolate(buildArgs(metaPath), options);
    if (outcome.error && (outcome.error as { code?: unknown }).code === "ENOENT") {
      throw new SandboxError("ISOLATE_NOT_FOUND", "isolate binary is not installed");
    }
    let metaText = "";
    try {
      metaText = await readFile(metaPath, "utf8");
    } catch {
      metaText = "";
    }
    return { metaText, outcome };
  } finally {
    await rm(metaDir, { recursive: true, force: true }).catch(() => {});
  }
}

export async function initBox(boxId: string): Promise<string> {
  const outcome = await execIsolate(buildIsolateInitArgs(boxId), {
    timeoutMs: 10_000,
    maxBuffer: 64 * 1024,
  });
  if (outcome.error) {
    throw new SandboxError(
      "ISOLATE_INIT_FAILED",
      outcome.stderr.toString("utf8") || outcome.error.message,
    );
  }
  return boxDir(boxId);
}

export async function cleanupBox(boxId: string): Promise<void> {
  await execIsolate(buildIsolateCleanupArgs(boxId), {
    timeoutMs: 10_000,
    maxBuffer: 64 * 1024,
  }).catch(() => {});
}

function fakeCompile(sourceCode: string): CompileResult {
  if (sourceCode.includes("FAKE_CE")) {
    return { ok: false, systemError: false, compileLog: "fake compile error", artifact: null };
  }
  if (sourceCode.includes("FAKE_SYSTEM_ERROR")) {
    return { ok: false, systemError: true, compileLog: "fake system error", artifact: null };
  }
  return {
    ok: true,
    systemError: false,
    compileLog: "",
    artifact: Buffer.from(sourceCode, "utf8"),
  };
}

function fakeOutput(sourceCode: string, input: Buffer): Buffer {
  const match = /FAKE_OUT:([^\n*#]*)/.exec(sourceCode);
  if (match) {
    return Buffer.from(match[1].trim(), "utf8");
  }
  return input;
}

function fakeRun(sourceCode: string, input: Buffer, limits: SandboxLimits): RunResult {
  const base: RunResult = {
    status: "OK",
    exitCode: 0,
    timeMs: 10,
    memoryKb: 1024,
    oomKilled: false,
    killed: false,
    message: "",
    stdout: fakeOutput(sourceCode, input),
    stderr: "",
    outputLimitExceeded: false,
  };
  if (sourceCode.includes("FAKE_SYSTEM_ERROR") || sourceCode.includes("FAKE_RUN_SYSTEM_ERROR")) {
    return { ...base, status: "XX", exitCode: null, message: "FAKE_SYSTEM_ERROR" };
  }
  if (sourceCode.includes("FAKE_TLE")) {
    return { ...base, status: "TO", timeMs: limits.timeMs, killed: true };
  }
  if (sourceCode.includes("FAKE_MLE")) {
    return { ...base, status: "SG", oomKilled: true, killed: true };
  }
  if (sourceCode.includes("FAKE_RTE")) {
    return { ...base, status: "SG", killed: true };
  }
  return base;
}

function commandForCompile(language: Language): readonly string[] {
  return LANGUAGE_CONFIG[language].compileArgs;
}

function combineLog(outcome: ExecOutcome, meta: IsolateMeta): string {
  const stderr = outcome.stderr.toString("utf8");
  return [outcome.stdout.toString("utf8"), stderr, meta.message].filter(Boolean).join("\n").slice(0, 32 * 1024);
}

export async function compile(
  language: Language,
  sourceCode: string,
  limits: SandboxLimits,
): Promise<CompileResult> {
  if (sandboxMode() === "fake") {
    return fakeCompile(sourceCode);
  }
  const boxId = resolveBoxId();
  const config = LANGUAGE_CONFIG[language];
  let initialized = false;
  try {
    const dir = await initBox(boxId);
    initialized = true;
    await writeFile(path.join(dir, config.sourceFile), sourceCode, { encoding: "utf8", mode: 0o600 });
    const { metaText, outcome } = await runWithMeta(
      (metaPath) =>
        buildIsolateRunArgs({
          boxId,
          command: commandForCompile(language),
          timeMs: FAKE_COMPILE_TIME_LIMIT_MS,
          memoryKb: Math.max(limits.memoryKb, COMPILE_MEMORY_FLOOR_KB),
          processes: COMPILE_PROCESSES,
          fsizeKb: COMPILE_FSIZE_KB,
          metaPath,
        }),
      {
        timeoutMs: FAKE_COMPILE_TIME_LIMIT_MS + 10_000,
        maxBuffer: 1024 * 1024,
      },
    );
    const meta = parseIsolateMeta(metaText);
    if (outcome.error && metaText === "") {
      return {
        ok: false,
        systemError: true,
        compileLog: (outcome.stderr.toString("utf8") || outcome.error.message).slice(0, 32 * 1024),
        artifact: null,
      };
    }
    if (meta.status === "XX") {
      return {
        ok: false,
        systemError: true,
        compileLog: combineLog(outcome, meta) || "ISOLATE_COMPILE_ERROR",
        artifact: null,
      };
    }
    if (meta.status !== "OK" || (meta.exitCode !== null && meta.exitCode !== 0)) {
      return {
        ok: false,
        systemError: false,
        compileLog: combineLog(outcome, meta) || "COMPILATION_FAILED",
        artifact: null,
      };
    }
    let artifact: Buffer;
    try {
      artifact = await readFile(path.join(dir, config.artifactFile));
    } catch {
      return {
        ok: false,
        systemError: true,
        compileLog: "COMPILED_ARTIFACT_MISSING",
        artifact: null,
      };
    }
    return { ok: true, systemError: false, compileLog: combineLog(outcome, meta), artifact };
  } catch (error) {
    if (error instanceof SandboxError) throw error;
    throw new SandboxError(
      "ISOLATE_COMPILE_FAILED",
      error instanceof Error ? error.message : "unknown sandbox error",
    );
  } finally {
    if (initialized) await cleanupBox(boxId);
  }
}

export async function runTestInFreshBox(
  language: Language,
  artifact: Buffer,
  inputPath: string,
  limits: SandboxLimits,
): Promise<RunResult> {
  const input = await readFile(inputPath);
  if (sandboxMode() === "fake") {
    return fakeRun(artifact.toString("utf8"), input, limits);
  }
  const boxId = resolveBoxId();
  const config = LANGUAGE_CONFIG[language];
  let initialized = false;
  try {
    const dir = await initBox(boxId);
    initialized = true;
    const artifactName = language === "cpp" ? config.artifactFile : config.sourceFile;
    await writeFile(path.join(dir, artifactName), artifact, {
      mode: language === "cpp" ? 0o700 : 0o600,
    });
    const outputBytes = Math.max(limits.outputKb * 1024, 1024);
    const { metaText, outcome } = await runWithMeta(
      (metaPath) =>
        buildIsolateRunArgs({
          boxId,
          command: config.runArgs,
          timeMs: limits.timeMs,
          memoryKb: limits.memoryKb,
          processes: 1,
          fsizeKb: Math.max(limits.outputKb, RUN_FSIZE_FLOOR_KB),
          metaPath,
        }),
      {
        stdin: input,
        timeoutMs: limits.timeMs + 15_000,
        maxBuffer: outputBytes + 1024,
      },
    );
    const meta = parseIsolateMeta(metaText);
    const outputLimitExceeded =
      (outcome.error as { code?: unknown } | null)?.code === "ENOBUFS" ||
      outcome.stdout.length > outputBytes;
    if (outcome.error && metaText === "") {
      return {
        ...meta,
        status: "XX",
        message: outcome.stderr.toString("utf8") || outcome.error.message,
        stdout: outcome.stdout.subarray(0, outputBytes),
        stderr: outcome.stderr.toString("utf8"),
        outputLimitExceeded,
      };
    }
    return {
      ...meta,
      stdout: outcome.stdout.subarray(0, outputBytes),
      stderr: outcome.stderr.toString("utf8").slice(0, 32 * 1024),
      outputLimitExceeded,
    };
  } catch (error) {
    if (error instanceof SandboxError) throw error;
    throw new SandboxError(
      "ISOLATE_RUN_FAILED",
      error instanceof Error ? error.message : "unknown sandbox error",
    );
  } finally {
    if (initialized) await cleanupBox(boxId);
  }
}
