"use server";

import { eq } from "drizzle-orm";
import { db, schema } from "@/db";
import { currentReader } from "@/lib/auth/session";

/**
 * The daily reminder signup. It records the address; nothing is sent — a
 * sender would read the `reminders` table.
 *
 * A signed-in reader always signs up with their account email, whatever the
 * form posts, so one account can't sign up someone else's address.
 */

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export type ReminderResult = { ok: true; email: string } | { ok: false; error: string };

export async function subscribeReminder(email?: string): Promise<ReminderResult> {
  const reader = await currentReader();
  const address = (reader?.email ?? (typeof email === "string" ? email : "")).trim().toLowerCase();
  if (!EMAIL.test(address) || address.length > 254) {
    return { ok: false, error: "That doesn’t look like an email address." };
  }

  await db()
    .insert(schema.reminders)
    .values({ email: address, userId: reader?.id ?? null })
    .onConflictDoUpdate({
      target: schema.reminders.email,
      set: { userId: reader?.id ?? null },
    });
  return { ok: true, email: address };
}

/** Whether the signed-in reader is on the list; false for guests. */
export async function reminderStatus(): Promise<boolean> {
  const reader = await currentReader();
  if (!reader) return false;
  const rows = await db()
    .select({ email: schema.reminders.email })
    .from(schema.reminders)
    .where(eq(schema.reminders.email, reader.email.toLowerCase()))
    .limit(1);
  return rows.length > 0;
}

/** Signed-in readers only: guests have no way to prove the address is theirs. */
export async function unsubscribeReminder(): Promise<boolean> {
  const reader = await currentReader();
  if (!reader) return false;
  await db()
    .delete(schema.reminders)
    .where(eq(schema.reminders.email, reader.email.toLowerCase()));
  return true;
}
