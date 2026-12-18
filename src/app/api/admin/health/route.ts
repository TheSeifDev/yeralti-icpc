import { NextResponse, type NextRequest } from "next/server";
import { requireRole } from "@/server/auth/guards";
import { getSql } from "@/server/db/client";
import { AppError } from "@/server/errors";
import { getQueueStatus } from "@/worker/queue";
import type { AdminHealthResponse } from "@/shared/schemas";

const WORKER_STALE_MS = 20_000;
const QUEUE_SLOW_SECONDS = 60;

type Timestamp = Date | string;

function toIso(value: Timestamp): string {
  return value instanceof Date ? value.toISOString() : new Date(value).toISOString();
}

export async function GET(request: NextRequest) {
  try {
    await requireRole(request, ["organizer"]);

    const [queue, heartbeatRows] = await Promise.all([
      getQueueStatus(),
      getSql()<{ last_heartbeat_at: Timestamp | null }[]>`
        SELECT max(last_heartbeat_at) AS last_heartbeat_at
        FROM worker_heartbeats
      `,
    ]);

    const heartbeatValue = heartbeatRows[0]?.last_heartbeat_at ?? null;
    const workerHeartbeatAt = heartbeatValue === null ? null : toIso(heartbeatValue);
    const heartbeatAgeMs =
      workerHeartbeatAt === null ? Number.POSITIVE_INFINITY : Date.now() - new Date(workerHeartbeatAt).getTime();
    const workerAlive = heartbeatAgeMs <= WORKER_STALE_MS;

    let status: AdminHealthResponse["status"];
    if (!workerAlive) {
      status = queue.queueLength > 0 ? "down" : "degraded";
    } else if (
      queue.oldestWaitSeconds !== null &&
      queue.oldestWaitSeconds > QUEUE_SLOW_SECONDS
    ) {
      status = "degraded";
    } else {
      status = "ok";
    }

    const body: AdminHealthResponse = {
      status,
      queueLength: queue.queueLength,
      oldestWaitSeconds: queue.oldestWaitSeconds,
      workerHeartbeatAt,
    };
    return NextResponse.json(body, { status: 200 });
  } catch (err) {
    if (err instanceof AppError) {
      return NextResponse.json(
        { error: { code: err.code, message: err.message } },
        { status: err.status },
      );
    }
    console.error("Health request failed", err instanceof Error ? err.name : "unknown");
    return NextResponse.json(
      { error: { code: "INTERNAL_ERROR", message: "Internal error" } },
      { status: 500 },
    );
  }
}
