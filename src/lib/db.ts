import { neon } from "@neondatabase/serverless";

export function getDb() {
  const url = process.env.DATABASE_URL;
  if (!url) {
    throw new Error("DATABASE_URL is not set");
  }
  return neon(url);
}

let schemaReady: Promise<void> | null = null;

export function ensureSchema() {
  if (!schemaReady) {
    schemaReady = (async () => {
      const sql = getDb();
      await sql`
        CREATE TABLE IF NOT EXISTS matches (
          id UUID PRIMARY KEY,
          player_names JSONB NOT NULL,
          totals JSONB NOT NULL,
          history JSONB NOT NULL,
          round_count INTEGER NOT NULL DEFAULT 0,
          status TEXT NOT NULL DEFAULT 'in_progress',
          created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
          updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
          completed_at TIMESTAMPTZ
        )
      `;
      await sql`
        CREATE INDEX IF NOT EXISTS matches_status_idx ON matches (status)
      `;
      await sql`
        CREATE INDEX IF NOT EXISTS matches_created_at_idx ON matches (created_at DESC)
      `;
    })();
  }
  return schemaReady;
}
