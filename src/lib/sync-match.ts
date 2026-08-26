export interface SyncMatchPayload {
  id: string;
  names: string[];
  totals: number[];
  history: number[][];
  status: "in_progress" | "completed";
}

export async function syncMatch(payload: SyncMatchPayload): Promise<void> {
  if (payload.history.length === 0) return;

  try {
    const res = await fetch("/api/matches", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    if (!res.ok) {
      console.error("Failed to sync match:", await res.text());
    }
  } catch (error) {
    console.error("Failed to sync match:", error);
  }
}
