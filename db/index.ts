import "server-only";
import { neon } from "@neondatabase/serverless";
import { drizzle, type NeonHttpDatabase } from "drizzle-orm/neon-http";
import * as schema from "./schema";

/**
 * Neon over HTTP: one round trip per query, no pool to manage, and it works
 * the same in serverless functions and locally.
 *
 * Created on first use rather than at import, so a build or a contributor
 * without `DATABASE_URL` only fails if something actually queries.
 */
let instance: NeonHttpDatabase<typeof schema> | null = null;

export function hasDatabase(): boolean {
  return Boolean(process.env.DATABASE_URL);
}

export function db(): NeonHttpDatabase<typeof schema> {
  if (!instance) {
    const url = process.env.DATABASE_URL;
    if (!url) throw new Error("DATABASE_URL is not set. Run `vercel env pull .env.local`.");
    instance = drizzle(neon(url), { schema });
  }
  return instance;
}

export { schema };
