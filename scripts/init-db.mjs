import { neon } from "@neondatabase/serverless";
import { readFileSync } from "fs";
import { resolve } from "path";

const envPath = resolve(process.cwd(), ".env.local");
const envContent = readFileSync(envPath, "utf8");
const match = envContent.match(/^DATABASE_URL=(.+)$/m);
if (!match) throw new Error("DATABASE_URL not found in .env.local");

const sql = neon(match[1].trim());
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
console.log("Schema initialized");
