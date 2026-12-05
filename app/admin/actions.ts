"use server";

import { and, eq, sql } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { db, schema } from "@/db";
import { requireAdmin } from "@/lib/auth/session";
import { GAMES, MODULES, editionNumber } from "@/lib/games/registry";
import { isPuzzleDate } from "@/lib/games/date";

/**
 * Puzzle authoring. Server actions are public endpoints, so each one checks
 * the caller is an admin and re-validates its input, whatever the UI did.
 *
 * Drafts may hold any JSON — authoring is allowed to be half-done. Publishing
 * requires the payload to pass the game's own `parsePuzzle`, so a reader can
 * never be served a puzzle the board can't play.
 */

export type ActionResult = { ok: true } | { ok: false; error: string };

function target(gameId: string, date: string) {
  const mod = MODULES[gameId];
  const config = GAMES[gameId];
  if (!mod || !config) throw new Error(`Unknown game "${gameId}"`);
  if (!isPuzzleDate(date)) throw new Error(`Bad date "${date}"`);
  return { mod, ctx: { gameId, date, edition: editionNumber(config, date) } };
}

function parseJson(text: string): unknown {
  try {
    return JSON.parse(text);
  } catch (err) {
    throw new Error(`Not valid JSON: ${(err as Error).message}`);
  }
}

/** Turn thrown errors into a message the editor can show verbatim. */
async function attempt(fn: () => Promise<void>): Promise<ActionResult> {
  try {
    await fn();
    return { ok: true };
  } catch (err) {
    // Let Next's redirect (from requireAdmin) through.
    if ((err as { digest?: string })?.digest?.startsWith("NEXT_REDIRECT")) throw err;
    return { ok: false, error: (err as Error).message || "Something went wrong" };
  }
}

function revalidate(gameId: string) {
  revalidatePath("/admin");
  revalidatePath(`/admin/${gameId}`, "layout");
}

/** Save the payload, as a draft or published. Creates the row if needed. */
export async function savePuzzle(input: {
  gameId: string;
  date: string;
  payload: string;
  status: "draft" | "published";
}): Promise<ActionResult> {
  await requireAdmin();
  return attempt(async () => {
    const { mod, ctx } = target(input.gameId, input.date);
    const payload = parseJson(input.payload);
    if (input.status === "published") mod.parsePuzzle(payload, ctx);

    const publishedAt = input.status === "published" ? sql`coalesce(${schema.puzzles.publishedAt}, now())` : null;
    await db()
      .insert(schema.puzzles)
      .values({
        gameId: ctx.gameId,
        date: ctx.date,
        payload,
        status: input.status,
        publishedAt: input.status === "published" ? new Date() : null,
      })
      .onConflictDoUpdate({
        target: [schema.puzzles.gameId, schema.puzzles.date],
        set: { payload, status: input.status, updatedAt: new Date(), publishedAt },
      });
    revalidate(ctx.gameId);
  });
}

/** Check a payload and return the puzzle a board would receive, for preview. */
export async function previewPuzzle(input: {
  gameId: string;
  date: string;
  payload: string;
}): Promise<{ ok: true; puzzle: unknown } | { ok: false; error: string }> {
  await requireAdmin();
  try {
    const { mod, ctx } = target(input.gameId, input.date);
    return { ok: true, puzzle: mod.parsePuzzle(parseJson(input.payload), ctx) };
  } catch (err) {
    return { ok: false, error: (err as Error).message };
  }
}

export async function deletePuzzle(input: { gameId: string; date: string }): Promise<ActionResult> {
  await requireAdmin();
  return attempt(async () => {
    const { ctx } = target(input.gameId, input.date);
    const { puzzles } = schema;
    await db()
      .delete(puzzles)
      .where(and(eq(puzzles.gameId, ctx.gameId), eq(puzzles.date, ctx.date)));
    revalidate(ctx.gameId);
  });
}
