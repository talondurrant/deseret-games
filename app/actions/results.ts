"use server";

import { eq } from "drizzle-orm";
import { db, schema } from "@/db";
import { currentReader } from "@/lib/auth/session";
import { GAMES } from "@/lib/games/registry";
import { currentPuzzleDate, isPuzzleDate } from "@/lib/games/date";

/**
 * The reader's results, server side. Guests keep everything in IndexedDB;
 * once signed in, finished puzzles are written here too, so a reader's record
 * follows them to another browser.
 *
 * The first result for a game and date is the one that counts — replays never
 * overwrite it, matching the profile store's "first finish wins" streak rule.
 */

export interface ResultInput {
  gameId: string;
  date: string;
  won: boolean;
  elapsedMs: number;
  moveCount: number;
}

/** Server actions are public endpoints: accept only well-formed, plausible rows. */
function clean(input: ResultInput): ResultInput | null {
  if (!input || typeof input !== "object") return null;
  const { gameId, date, won, elapsedMs, moveCount } = input;
  if (typeof gameId !== "string" || !GAMES[gameId]) return null;
  if (typeof date !== "string" || !isPuzzleDate(date) || date > currentPuzzleDate()) return null;
  if (typeof won !== "boolean") return null;
  if (!Number.isFinite(elapsedMs) || elapsedMs < 0) return null;
  if (!Number.isFinite(moveCount) || moveCount < 0) return null;
  return {
    gameId,
    date,
    won,
    elapsedMs: Math.min(Math.round(elapsedMs), 2 ** 31 - 1),
    moveCount: Math.min(Math.round(moveCount), 2 ** 31 - 1),
  };
}

/** Record one finished puzzle. A no-op for guests. */
export async function saveResult(input: ResultInput): Promise<void> {
  const reader = await currentReader();
  const row = clean(input);
  if (!reader || !row) return;
  await db()
    .insert(schema.results)
    .values({ userId: reader.id, ...row })
    .onConflictDoNothing();
}

/**
 * Upload whatever this browser has that the account doesn't, then return the
 * account's full record. Null for guests.
 */
export async function syncResults(local: ResultInput[]): Promise<ResultInput[] | null> {
  const reader = await currentReader();
  if (!reader) return null;

  const rows = (Array.isArray(local) ? local : [])
    .slice(0, 5000)
    .map(clean)
    .filter((row): row is ResultInput => row !== null)
    .map((row) => ({ userId: reader.id, ...row }));

  if (rows.length) await db().insert(schema.results).values(rows).onConflictDoNothing();

  const { results } = schema;
  return db()
    .select({
      gameId: results.gameId,
      date: results.date,
      won: results.won,
      elapsedMs: results.elapsedMs,
      moveCount: results.moveCount,
    })
    .from(results)
    .where(eq(results.userId, reader.id));
}
