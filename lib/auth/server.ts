import "server-only";
import { createNeonAuth } from "@neon/auth/next/server";

/**
 * Neon Auth (managed Better Auth). Users and sessions live in the database's
 * `neon_auth` schema. Import this only inside `lib/auth` and the auth API
 * route — the rest of the app goes through `lib/auth/session.ts`, so swapping
 * to Deseret's own auth later touches one folder.
 */
export const auth = createNeonAuth({
  baseUrl: process.env.NEON_AUTH_BASE_URL!,
  cookies: { secret: process.env.NEON_AUTH_COOKIE_SECRET! },
});
