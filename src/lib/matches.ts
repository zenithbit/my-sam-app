import { ensureSchema, getDb } from "./db";

export interface MatchPayload {
  id: string;
  names: string[];
  totals: number[];
  history: number[][];
  status: "in_progress" | "completed";
}

export async function upsertMatch(payload: MatchPayload) {
  await ensureSchema();
  const sql = getDb();
  const roundCount = payload.history.length;

  if (payload.status === "completed") {
    await sql`
      INSERT INTO matches (id, player_names, totals, history, round_count, status, completed_at, updated_at)
      VALUES (
        ${payload.id}::uuid,
        ${JSON.stringify(payload.names)}::jsonb,
        ${JSON.stringify(payload.totals)}::jsonb,
        ${JSON.stringify(payload.history)}::jsonb,
        ${roundCount},
        ${payload.status},
        NOW(),
        NOW()
      )
      ON CONFLICT (id) DO UPDATE SET
        player_names = EXCLUDED.player_names,
        totals = EXCLUDED.totals,
        history = EXCLUDED.history,
        round_count = EXCLUDED.round_count,
        status = EXCLUDED.status,
        completed_at = NOW(),
        updated_at = NOW()
    `;
    return;
  }

  await sql`
    INSERT INTO matches (id, player_names, totals, history, round_count, status, updated_at)
    VALUES (
      ${payload.id}::uuid,
      ${JSON.stringify(payload.names)}::jsonb,
      ${JSON.stringify(payload.totals)}::jsonb,
      ${JSON.stringify(payload.history)}::jsonb,
      ${roundCount},
      ${payload.status},
      NOW()
    )
    ON CONFLICT (id) DO UPDATE SET
      player_names = EXCLUDED.player_names,
      totals = EXCLUDED.totals,
      history = EXCLUDED.history,
      round_count = EXCLUDED.round_count,
      status = EXCLUDED.status,
      updated_at = NOW()
  `;
}
