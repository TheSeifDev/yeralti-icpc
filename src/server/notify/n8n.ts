// No-op stub by contract: must never throw, 3s timeout in real impl, IDs only (no code). Replaced by N5.
export async function notify(
  event: "system_error" | "alert_created",
  ids: Record<string, string>,
): Promise<void> {
  void event;
  void ids;
}
