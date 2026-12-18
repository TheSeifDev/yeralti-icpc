export async function notify(
  event: "system_error" | "alert_created",
  ids: Record<string, string>,
): Promise<void> {
  void event;
  void ids;
}
