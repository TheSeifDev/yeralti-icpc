import type { Status, Verdict } from "@/shared/schemas";

export interface QueueLease {
  submissionId: string;
  workerId: string;
  expiresAtMs: number;
}

interface SubmissionState {
  status: Status;
  verdict: Verdict | null;
}

export class InMemoryLeaseQueue {
  private readonly leases = new Map<string, QueueLease>();
  private readonly states = new Map<string, SubmissionState>();

  public claim(submissionId: string, workerId: string, ttlMs: number, nowMs = Date.now()): QueueLease | null {
    const existing = this.leases.get(submissionId);
    if (existing && existing.expiresAtMs > nowMs && existing.workerId !== workerId) {
      return null;
    }
    const lease: QueueLease = { submissionId, workerId, expiresAtMs: nowMs + ttlMs };
    this.leases.set(submissionId, lease);
    this.states.set(submissionId, { status: "running", verdict: null });
    return lease;
  }

  public complete(submissionId: string, workerId: string, verdict: Verdict): boolean {
    const current = this.leases.get(submissionId);
    if (!current || current.workerId !== workerId) {
      return false;
    }
    this.leases.delete(submissionId);
    this.states.set(submissionId, { status: "done", verdict });
    return true;
  }

  public getStatus(submissionId: string): Status {
    return this.states.get(submissionId)?.status ?? "queued";
  }

  public getVerdict(submissionId: string): Verdict | null {
    return this.states.get(submissionId)?.verdict ?? null;
  }
}
