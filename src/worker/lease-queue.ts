import type { Verdict } from "@/shared/contracts";

export interface QueueLease {
  submissionId: string;
  workerId: string;
  expiresAtMs: number;
}

export class InMemoryLeaseQueue {
  private readonly leases = new Map<string, QueueLease>();
  private readonly verdicts = new Map<string, Verdict>();

  public claim(submissionId: string, workerId: string, ttlMs: number, nowMs = Date.now()): QueueLease | null {
    if (!submissionId || !workerId || !Number.isFinite(ttlMs) || ttlMs <= 0) return null;
    const existing = this.leases.get(submissionId);
    if (existing && existing.expiresAtMs <= nowMs) this.leases.delete(submissionId);
    if (existing && existing.expiresAtMs > nowMs && existing.workerId !== workerId) {
      return null;
    }
    const lease: QueueLease = { submissionId, workerId, expiresAtMs: nowMs + ttlMs };
    this.leases.set(submissionId, lease);
    this.verdicts.set(submissionId, "RUNNING");
    return lease;
  }

  public renew(submissionId: string, workerId: string, ttlMs: number, nowMs = Date.now()): QueueLease | null {
    const current = this.leases.get(submissionId);
    if (!current || current.workerId !== workerId || current.expiresAtMs <= nowMs || ttlMs <= 0) return null;
    const renewed = { ...current, expiresAtMs: nowMs + ttlMs };
    this.leases.set(submissionId, renewed);
    return renewed;
  }

  public releaseExpired(nowMs = Date.now()): number {
    let released = 0;
    for (const [id, lease] of this.leases) {
      if (lease.expiresAtMs <= nowMs) {
        this.leases.delete(id);
        released += 1;
      }
    }
    return released;
  }

  public complete(submissionId: string, workerId: string, verdict: Verdict): boolean {
    const current = this.leases.get(submissionId);
    if (!current || current.workerId !== workerId) {
      return false;
    }
    this.leases.delete(submissionId);
    this.verdicts.set(submissionId, verdict);
    return true;
  }

  public getVerdict(submissionId: string): Verdict {
    return this.verdicts.get(submissionId) ?? "PENDING";
  }
}
