import { GAMES, editionNumber } from "./registry";
import type { PlaceholderPuzzle } from "./rules";
import type { PuzzleDate } from "./date";

/**
 * Puzzle payloads.
 *
 * In production these are pre-published to the CDN as static JSON by the Arc
 * publish webhook — never generated at request time — and `next: { tags }` lets
 * that same webhook call `revalidateTag('puzzle:beehive:2026-08-24')` on a
 * correction. That seam is intact below and switches on `PUZZLE_CDN`.
 *
 * With no CDN configured (the prototype's default) the payload is derived
 * locally from the registry. It is deterministic per game and date, so a URL
 * always resolves to the same puzzle.
 */
export async function fetchPuzzle(
  gameId: string,
  date: PuzzleDate,
): Promise<PlaceholderPuzzle | null> {
  const config = GAMES[gameId];
  if (!config) return null;

  if (process.env.PUZZLE_CDN) {
    const res = await fetch(`${process.env.PUZZLE_CDN}/${gameId}/${date}.json`, {
      next: { tags: [`puzzle:${gameId}:${date}`], revalidate: 3600 },
    });
    if (!res.ok) return null;
    return res.json();
  }

  return {
    gameId,
    date,
    edition: editionNumber(config, date),
    total: config.progress.total,
    unit: config.progress.unit,
  };
}
