import type { SupportedLanguage, SubmissionJob } from "./contracts";

const SUPPORTED_LANGUAGES = new Set<SupportedLanguage>(["cpp", "python", "java", "rust"]);

export interface CreateSubmissionInput {
  contestId: string;
  problemCode: string;
  teamId: string;
  language: SupportedLanguage;
  sourceCode: string;
  timeLimitMs?: number;
  memoryLimitMb?: number;
}

export function parseCreateSubmissionInput(raw: unknown): {
  ok: boolean;
  data?: CreateSubmissionInput;
  errors: string[];
} {
  const errors: string[] = [];
  if (!raw || typeof raw !== "object") {
    return { ok: false, errors: ["INVALID_PAYLOAD"] };
  }

  const obj = raw as Record<string, unknown>;
  const contestId = typeof obj.contestId === "string" ? obj.contestId.trim() : "";
  const problemCode = typeof obj.problemCode === "string" ? obj.problemCode.trim() : "";
  const teamId = typeof obj.teamId === "string" ? obj.teamId.trim() : "";
  const language = obj.language as SupportedLanguage;
  const sourceCode = typeof obj.sourceCode === "string" ? obj.sourceCode : "";

  if (!contestId) errors.push("MISSING_CONTEST_ID");
  if (!problemCode) errors.push("MISSING_PROBLEM_CODE");
  if (!teamId) errors.push("MISSING_TEAM_ID");
  if (!SUPPORTED_LANGUAGES.has(language)) errors.push("UNSUPPORTED_LANGUAGE");
  if (!sourceCode.trim()) errors.push("EMPTY_SOURCE_CODE");

  const timeLimitMs =
    typeof obj.timeLimitMs === "number" && Number.isFinite(obj.timeLimitMs)
      ? obj.timeLimitMs
      : 2000;
  const memoryLimitMb =
    typeof obj.memoryLimitMb === "number" && Number.isFinite(obj.memoryLimitMb)
      ? obj.memoryLimitMb
      : 256;

  if (timeLimitMs <= 0 || timeLimitMs > 15_000) errors.push("INVALID_TIME_LIMIT");
  if (memoryLimitMb < 32 || memoryLimitMb > 2048) errors.push("INVALID_MEMORY_LIMIT");

  if (errors.length > 0) {
    return { ok: false, errors };
  }

  return {
    ok: true,
    data: {
      contestId,
      problemCode,
      teamId,
      language,
      sourceCode,
      timeLimitMs,
      memoryLimitMb,
    },
    errors: [],
  };
}

export function toSubmissionJob(id: string, input: CreateSubmissionInput, nowIso = new Date().toISOString()): SubmissionJob {
  return {
    id,
    contestId: input.contestId,
    problemCode: input.problemCode,
    teamId: input.teamId,
    language: input.language,
    timeLimitMs: input.timeLimitMs ?? 2000,
    memoryLimitMb: input.memoryLimitMb ?? 256,
    createdAtIso: nowIso,
  };
}
