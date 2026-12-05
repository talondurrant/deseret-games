import "server-only";
import { and, asc, count, desc, eq, gte, lte } from "drizzle-orm";
import { db, schema } from "@/db";
import type { PuzzleDate } from "@/lib/games/date";

/** Admin-side reads. Every caller has already passed `requireAdmin`. */

const { puzzles } = schema;

export type PuzzleStatus = "draft" | "published";

export async function puzzleStatuses(
  gameId: string,
  from: PuzzleDate,
  to: PuzzleDate,
): Promise<Record<PuzzleDate, PuzzleStatus>> {
  const rows = await db()
    .select({ date: puzzles.date, status: puzzles.status })
    .from(puzzles)
    .where(and(eq(puzzles.gameId, gameId), gte(puzzles.date, from), lte(puzzles.date, to)));
  return Object.fromEntries(rows.map((r) => [r.date, r.status]));
}

export async function getPuzzle(gameId: string, date: PuzzleDate) {
  const [row] = await db()
    .select()
    .from(puzzles)
    .where(and(eq(puzzles.gameId, gameId), eq(puzzles.date, date)))
    .limit(1);
  return row ?? null;
}

/** Every game's rows from `from` on — enough to summarise the schedule. */
export async function upcoming(from: PuzzleDate) {
  return db()
    .select({ gameId: puzzles.gameId, date: puzzles.date, status: puzzles.status })
    .from(puzzles)
    .where(gte(puzzles.date, from))
    .orderBy(asc(puzzles.date));
}

/** The daily reminder list, newest first, and how long it is. */
export async function reminderList(limit = 25) {
  const [rows, [{ total }]] = await Promise.all([
    db()
      .select()
      .from(schema.reminders)
      .orderBy(desc(schema.reminders.createdAt))
      .limit(limit),
    db().select({ total: count() }).from(schema.reminders),
  ]);
  return { rows, total };
}
