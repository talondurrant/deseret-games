import "server-only";
import { and, eq } from "drizzle-orm";
import { db, hasDatabase, schema } from "@/db";
import { GAMES, MODULES, editionNumber } from "./registry";
import type { PuzzleDate } from "./date";

/**
 * The puzzle for a game and date, typed by the game's own module.
 *
 * Published rows in Neon win. With none, the module's `samplePuzzle` stands in
 * (placeholder games define one; real games shouldn't), and otherwise the date
 * has no puzzle. Every payload goes through `parsePuzzle`, so a malformed row
 * fails loudly here rather than inside a board.
 *
 * One indexed lookup over Neon's HTTP driver per render.
 */
export async function fetchPuzzle(gameId: string, date: PuzzleDate): Promise<unknown | null> {
  const mod = MODULES[gameId];
  const config = GAMES[gameId];
  if (!mod || !config) return null;

  const ctx = { gameId, date, edition: editionNumber(config, date) };
  const payload = (await publishedPayload(gameId, date)) ?? mod.samplePuzzle?.(ctx);
  return payload === undefined ? null : mod.parsePuzzle(payload, ctx);
}

async function publishedPayload(gameId: string, date: PuzzleDate): Promise<unknown | undefined> {
  if (!hasDatabase()) return undefined;
  const { puzzles } = schema;
  const [row] = await db()
    .select({ payload: puzzles.payload })
    .from(puzzles)
    .where(
      and(eq(puzzles.gameId, gameId), eq(puzzles.date, date), eq(puzzles.status, "published")),
    )
    .limit(1);
  return row?.payload;
}
