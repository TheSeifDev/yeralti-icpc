import type { SupportedLanguage, Verdict } from "@/shared/contracts";

export interface SandboxLimits {
  timeLimitMs: number;
  memoryLimitMb: number;
  maxOutputBytes: number;
  pidsLimit: number;
}

export interface SandboxExecutionInput {
  language: SupportedLanguage;
  sourceCode: string;
  stdin: string;
  limits: SandboxLimits;
}

export interface SandboxExecutionResult {
  verdict: Verdict;
  durationMs: number;
  exitCode: number;
  stdout: string;
  stderr: string;
}

export const DEFAULT_SANDBOX_LIMITS: SandboxLimits = {
  timeLimitMs: 2000,
  memoryLimitMb: 256,
  maxOutputBytes: 64 * 1024,
  pidsLimit: 32,
};

export function validateSandboxInput(input: SandboxExecutionInput): string[] {
  const errors: string[] = [];
  if (!input.sourceCode.trim()) {
    errors.push("EMPTY_SOURCE");
  }
  if (input.limits.timeLimitMs <= 0 || input.limits.timeLimitMs > 15_000) {
    errors.push("INVALID_TIME_LIMIT");
  }
  if (input.limits.memoryLimitMb < 32 || input.limits.memoryLimitMb > 2048) {
    errors.push("INVALID_MEMORY_LIMIT");
  }
  return errors;
}
