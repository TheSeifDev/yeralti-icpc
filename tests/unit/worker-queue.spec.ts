import path from "node:path";
import { describe, expect, it } from "vitest";
import {
  formatSseEvent,
  shouldDeliverToTeam,
  SSE_HEARTBEAT,
} from "../../src/server/judge/submission-events";
import { isAttemptExhausted, isLeaseExpired } from "../../src/worker/queue";
import { resolveTestPath } from "../../src/worker/test-paths";

describe("lease helpers", () => {
  it("detects expired and active leases", () => {
    const now = Date.parse("2026-12-18T10:00:00.000Z");
    expect(isLeaseExpired(null, now)).toBe(false);
    expect(isLeaseExpired(new Date(now - 1), now)).toBe(true);
    expect(isLeaseExpired(new Date(now + 1), now)).toBe(false);
    expect(isLeaseExpired("2026-12-18T09:59:59.000Z", now)).toBe(true);
  });

  it("treats attempt 3 as exhausted", () => {
    expect(isAttemptExhausted(1)).toBe(false);
    expect(isAttemptExhausted(2)).toBe(false);
    expect(isAttemptExhausted(3)).toBe(true);
    expect(isAttemptExhausted(4)).toBe(true);
  });
});

describe("resolveTestPath", () => {
  const dataDir = path.resolve("/srv/yeralti/data");

  it("accepts relative and absolute paths under DATA_DIR", () => {
    expect(resolveTestPath(dataDir, "problems/p-1/v1/1.in")).toBe(
      path.join(dataDir, "problems", "p-1", "v1", "1.in"),
    );
    const absolute = path.join(dataDir, "problems", "p-1", "v1", "1.out");
    expect(resolveTestPath(dataDir, absolute)).toBe(absolute);
  });

  it("rejects traversal, outside absolute paths, empty paths, and DATA_DIR itself", () => {
    expect(resolveTestPath(dataDir, "../secret.txt")).toBeNull();
    expect(resolveTestPath(dataDir, "problems/../../secret.txt")).toBeNull();
    expect(resolveTestPath(dataDir, path.join(dataDir, "..", "secret.txt"))).toBeNull();
    expect(resolveTestPath(dataDir, "")).toBeNull();
    expect(resolveTestPath(dataDir, "\\0bad")).toBeNull();
    expect(resolveTestPath(dataDir, ".")).toBeNull();
  });
});

describe("SSE event helpers", () => {
  it("delivers events only to the owning team", () => {
    expect(shouldDeliverToTeam("team-a", "team-a")).toBe(true);
    expect(shouldDeliverToTeam("team-a", "team-b")).toBe(false);
  });

  it("formats submission SSE events with only id, status, and verdict", () => {
    const payload = formatSseEvent({
      id: "00000000-0000-4000-8000-000000000003",
      status: "done",
      verdict: "AC",
    });
    expect(payload).toBe(
      `event: submission\ndata: {"id":"00000000-0000-4000-8000-000000000003","status":"done","verdict":"AC"}\n\n`,
    );
    expect(payload).not.toContain("code");
    expect(SSE_HEARTBEAT.startsWith(":")).toBe(true);
  });
});
