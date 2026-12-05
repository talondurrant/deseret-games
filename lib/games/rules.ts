import type { GameRules } from "./playStore";
import type { PuzzleDate } from "./date";

/**
 * Placeholder rules — the stand-in for five real engines.
 *
 * The handoff leaves the game canvas deliberately unresolved, so this prototype
 * ships one generic rule set that every game shares: each "advance" move fills
 * one unit of progress (a word, a clue, a square, a question) and filling the
 * last one wins. Shuffle re-orders without scoring.
 *
 * That is enough to exercise everything around the canvas for real — the live
 * progress strip, the pause-on-hidden timer, resume from IndexedDB, the results
 * card, streaks, and the archive. Replacing it later means writing a real
 * `GameRules` per game and swapping the entry in the registry; nothing in the
 * chrome has to change.
 */

export interface PlaceholderPuzzle {
  gameId: string;
  date: PuzzleDate;
  edition: number;
  /** Units of progress needed to solve — mirrors `config.progress.total`. */
  total: number;
  unit: string;
}

export interface PlaceholderBoardState {
  filled: number;
  total: number;
  /** Bumped by shuffle so the canvas can show that something happened. */
  order: number;
}

export type PlaceholderMove = { kind: "advance" } | { kind: "shuffle" };

/**
 * How much one submit fills. A real Beehive is 32 words found over four
 * minutes; asking a reviewer to click Submit 32 times to reach the results card
 * would make the prototype feel broken, so a submit takes an eighth of the
 * puzzle and every game reaches its results screen in eight moves.
 */
export const stepFor = (total: number) => Math.max(1, Math.ceil(total / 8));

export function placeholderRules(
  gameId: string,
): GameRules<PlaceholderPuzzle, PlaceholderBoardState, PlaceholderMove> {
  return {
    gameId,
    version: 1,

    createBoard(puzzle) {
      return { filled: 0, total: puzzle.total, order: 0 };
    },

    applyMove(board, move) {
      if (move.kind === "shuffle") {
        board.order += 1;
        return;
      }
      board.filled = Math.min(board.total, board.filled + stepFor(board.total));
      if (board.filled >= board.total) return "won";
    },
  };
}
