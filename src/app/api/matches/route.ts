import { NextResponse } from "next/server";
import { upsertMatch, type MatchPayload } from "@/lib/matches";

function isValidPayload(body: unknown): body is MatchPayload {
  if (!body || typeof body !== "object") return false;
  const data = body as Record<string, unknown>;
  return (
    typeof data.id === "string" &&
    Array.isArray(data.names) &&
    data.names.every((n) => typeof n === "string") &&
    Array.isArray(data.totals) &&
    data.totals.every((n) => typeof n === "number") &&
    Array.isArray(data.history) &&
    data.history.every(
      (round) =>
        Array.isArray(round) && round.every((score) => typeof score === "number")
    ) &&
    (data.status === "in_progress" || data.status === "completed")
  );
}

export async function POST(request: Request) {
  try {
    const body = await request.json();
    if (!isValidPayload(body)) {
      return NextResponse.json({ error: "Invalid payload" }, { status: 400 });
    }

    if (body.history.length > 0) {
      for (const round of body.history) {
        const sum = round.reduce((a, b) => a + b, 0);
        if (sum !== 0) {
          return NextResponse.json(
            { error: "Each round must sum to zero" },
            { status: 400 }
          );
        }
      }
    }

    await upsertMatch(body);
    return NextResponse.json({ ok: true, id: body.id });
  } catch (error) {
    console.error("Failed to save match:", error);
    return NextResponse.json({ error: "Failed to save match" }, { status: 500 });
  }
}
