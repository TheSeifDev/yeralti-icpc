import type { UserRole } from "../auth/guards";

export interface AuditEvent {
  timestampIso: string;
  actorId: string;
  actorRole: UserRole;
  action: "contest.create" | "problem.upsert" | "team.export_csv" | "zip.validate";
  target: string;
  outcome: "allow" | "deny";
}

export class MemoryAuditLog {
  private readonly events: AuditEvent[] = [];

  public record(event: Omit<AuditEvent, "timestampIso">, nowIso = new Date().toISOString()): AuditEvent {
    const entry: AuditEvent = { ...event, timestampIso: nowIso };
    this.events.push(entry);
    return entry;
  }

  public list(): readonly AuditEvent[] {
    return this.events;
  }
}
