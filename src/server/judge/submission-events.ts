import type { ISql } from "postgres";
import { getSql } from "@/server/db/client";
import {
  uuidSchema,
  type Status,
  type SubmissionStreamEvent,
  type Verdict,
} from "@/shared/schemas";

export const SUBMISSION_CHANNEL = "submission_changed";
export const SSE_HEARTBEAT = ": keep-alive\n\n";

interface TeamSubscriber {
  teamId: string;
  onEvent: (event: SubmissionStreamEvent) => void;
}

const subscribers = new Set<TeamSubscriber>();
let listener: { unlisten(): Promise<void> } | null = null;
let listenerStarting: Promise<void> | null = null;

export function shouldDeliverToTeam(subscriberTeamId: string, ownerTeamId: string): boolean {
  return subscriberTeamId === ownerTeamId;
}

export function formatSseEvent(event: SubmissionStreamEvent): string {
  return `event: submission\ndata: ${JSON.stringify(event)}\n\n`;
}

export async function notifySubmissionChanged(db: ISql, submissionId: string): Promise<void> {
  await db`SELECT pg_notify(${SUBMISSION_CHANNEL}, ${submissionId})`;
}

async function dispatchNotification(submissionId: string): Promise<void> {
  if (!uuidSchema.safeParse(submissionId).success) return;
  try {
    const rows = await getSql()<{
      id: string;
      team_id: string;
      status: Status;
      verdict: Verdict | null;
    }[]>`
      SELECT id, team_id, status, verdict FROM submissions WHERE id = ${submissionId} LIMIT 1
    `;
    const row = rows[0];
    if (!row) return;
    const event: SubmissionStreamEvent = {
      id: row.id,
      status: row.status,
      verdict: row.verdict,
    };
    for (const subscriber of subscribers) {
      if (!shouldDeliverToTeam(subscriber.teamId, row.team_id)) continue;
      try {
        subscriber.onEvent(event);
      } catch {
        // A broken subscriber must not affect other teams.
      }
    }
  } catch {
    // Polling fallback on the client covers transient notification failures.
  }
}

async function ensureListener(): Promise<void> {
  if (listener) return;
  if (listenerStarting) return listenerStarting;
  listenerStarting = (async () => {
    const sql = getSql();
    const request = sql.listen(SUBMISSION_CHANNEL, (submissionId) => {
      void dispatchNotification(submissionId);
    });
    listener = await request;
  })().catch((error: unknown) => {
    listener = null;
    listenerStarting = null;
    throw error;
  });
  return listenerStarting;
}

export async function subscribeTeamSubmissions(
  teamId: string,
  onEvent: (event: SubmissionStreamEvent) => void,
): Promise<() => void> {
  await ensureListener();
  const subscriber: TeamSubscriber = { teamId, onEvent };
  subscribers.add(subscriber);
  return () => {
    subscribers.delete(subscriber);
  };
}

export async function stopSubmissionEventHub(): Promise<void> {
  subscribers.clear();
  if (listener) {
    const current = listener;
    listener = null;
    listenerStarting = null;
    await current.unlisten().catch(() => {});
  }
}
