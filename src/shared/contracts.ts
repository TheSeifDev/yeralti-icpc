export type Verdict =
  | "PENDING"
  | "RUNNING"
  | "AC"
  | "WA"
  | "TLE"
  | "MLE"
  | "RE"
  | "CE";

export type SupportedLanguage = "cpp" | "python" | "java" | "rust";

export interface SubmissionJob {
  id: string;
  contestId: string;
  problemCode: string;
  teamId: string;
  language: SupportedLanguage;
  timeLimitMs: number;
  memoryLimitMb: number;
  createdAtIso: string;
}

export interface ScoreboardRow {
  teamId: string;
  teamName: string;
  solvedCount: number;
  penaltyMinutes: number;
  lastAcceptedAtIso?: string;
}
