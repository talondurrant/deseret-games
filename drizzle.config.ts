import { config } from "dotenv";
import { defineConfig } from "drizzle-kit";

// Locally, credentials come from `vercel env pull .env.local`; on Vercel they
// are already in the environment.
config({ path: ".env.local", quiet: true });

export default defineConfig({
  schema: "./db/schema.ts",
  out: "./db/migrations",
  dialect: "postgresql",
  // Migrations run DDL, so they use the direct (unpooled) connection.
  dbCredentials: { url: process.env.DATABASE_URL_UNPOOLED ?? process.env.DATABASE_URL! },
  // Leave Neon Auth's tables alone.
  schemaFilter: ["public"],
});
