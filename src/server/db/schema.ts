import type { SupportedLanguage, Verdict } from "@/shared/contracts";

export interface ContestRecord {
  id: string;
  slug: string;
  title: string;
  startsAtIso: string;
  endsAtIso: string;
  frozen: boolean;
}

export interface ProblemRecord {
  id: string;
  contestId: string;
  code: string;
  title: string;
  timeLimitMs: number;
  memoryLimitMb: number;
}

export interface SubmissionRecord {
  id: string;
  contestId: string;
  problemId: string;
  teamId: string;
  language: SupportedLanguage;
  verdict: Verdict;
  leaseOwner?: string;
  leaseExpiresAtMs?: number;
  createdAtIso: string;
}
