import "server-only";
import { redirect } from "next/navigation";
import { sql } from "drizzle-orm";
import { db } from "@/db";
import { auth } from "./server";

/**
 * The app's whole view of identity, server side. Nothing outside `lib/auth`
 * talks to the auth provider directly.
 */
export interface Reader {
  id: string;
  name: string;
  email: string;
  isAdmin: boolean;
}

/** The signed-in reader, or null for a guest. */
export async function currentReader(): Promise<Reader | null> {
  const { data } = await auth.getSession();
  const user = data?.user;
  if (!user) return null;
  return {
    id: user.id,
    name: user.name,
    email: user.email,
    isAdmin: await hasAdminRole(user.id),
  };
}

/**
 * Admin is `role = 'admin'` on the Neon Auth user row (`pnpm make-admin`).
 * Read from the table rather than the session so granting or revoking takes
 * effect immediately instead of when the session cache expires.
 */
async function hasAdminRole(userId: string): Promise<boolean> {
  const rows = await db().execute<{ role: string | null }>(
    sql`select role from neon_auth.user where id = ${userId} limit 1`,
  );
  return rows.rows[0]?.role === "admin";
}

/** For admin pages and actions: send guests to sign in, refuse everyone else. */
export async function requireAdmin(next = "/admin"): Promise<Reader> {
  const reader = await currentReader();
  if (!reader) redirect(`/sign-in?next=${encodeURIComponent(next)}`);
  if (!reader.isAdmin) redirect("/");
  return reader;
}
