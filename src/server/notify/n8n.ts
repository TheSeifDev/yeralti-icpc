import { createHmac } from "node:crypto";

const ALLOWED_IDS = new Set(["chat_id", "submission_id", "problem_id", "user_id", "event_id", "run_id"]);

function safePayload(event: string, ids: Record<string, string>): Record<string, string> {
  const payload: Record<string, string> = { event };
  for (const [key, value] of Object.entries(ids)) {
    if (ALLOWED_IDS.has(key) && value.trim()) payload[key] = value.trim();
  }
  return payload;
}

export async function notify(event: "system_error" | "alert_created", ids: Record<string, string>): Promise<boolean> {
  const url = process.env.N8N_WEBHOOK_URL?.trim();
  const secret = process.env.N8N_WEBHOOK_SECRET?.trim();
  if (!url || !secret) return false;
  const body = JSON.stringify(safePayload(event, ids));
  const timestamp = Math.floor(Date.now() / 1000).toString();
  const signature = createHmac("sha256", secret).update(`${timestamp}.${body}`).digest("hex");
  const response = await fetch(url, {
    method: "POST",
    headers: { "content-type": "application/json", "x-yeralti-timestamp": timestamp, "x-yeralti-signature": `sha256=${signature}` },
    body,
    signal: AbortSignal.timeout(5000),
  });
  if (!response.ok) throw new Error(`N8N_WEBHOOK_${response.status}`);
  return true;
}
