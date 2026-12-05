"use server";

import { currentReader } from "@/lib/auth/session";

/**
 * Whether the signed-in reader is an admin. The client session doesn't carry
 * the role, so the UI asks; it's only used to show the Admin link — every
 * admin page and action checks again on its own.
 */
export async function isAdmin(): Promise<boolean> {
  return (await currentReader())?.isAdmin ?? false;
}
