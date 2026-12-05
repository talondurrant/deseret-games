import { GAMES, MODULES, editionNumber } from "./registry";
import type { PuzzleDate } from "./date";

/**
 * Puzzle payloads, as the game's own module types them.
 *
 * For now every puzzle comes from the module's `samplePuzzle`. Once puzzles
 * are authored in the admin this reads the published row from the database and
 * runs it through `parsePuzzle`, falling back to the sample only in dev.
 */
export async function fetchPuzzle(gameId: string, date: PuzzleDate): Promise<unknown | null> {
  const mod = MODULES[gameId];
  const config = GAMES[gameId];
  if (!mod || !config) return null;

  const sample = mod.samplePuzzle?.({ gameId, date, edition: editionNumber(config, date) });
  return sample === undefined ? null : mod.parsePuzzle(sample);
}
