import { config } from "dotenv";
import { defineConfig } from "prisma/config";

config();

// Migrations need the session-mode connection (port 5432), not Supabase's
// transaction pooler (port 6543) in DATABASE_URL. Supabase's own docs call it
// DIRECT_URL; older setups here used DIRECT_DATABASE_URL. CI has a plain
// Postgres and sets only DATABASE_URL, so that is the last fallback.
export default defineConfig({
  schema: "prisma/schema.prisma",
  datasource: {
    url:
      process.env.DIRECT_DATABASE_URL ||
      process.env.DIRECT_URL ||
      process.env.DATABASE_URL,
  },
  migrations: {
    seed: "npx tsx scripts/sync-admin-credentials.mts",
  },
});
