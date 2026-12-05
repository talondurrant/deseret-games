import type { GameRules } from "@/lib/games/playStore";
import type { GameConfigInput, GameModule } from "../types";

/**
 * The placeholder engine — a stand-in that exercises everything around the
 * canvas (progress strip, timer, resume, results, streaks, archive) without
 * being a real game. Each "advance" fills one unit of progress; filling the
 * last one wins. Shuffle re-orders without scoring.
 *
 * It doubles as the reference implementation of `GameModule`.
 */

export interface PlaceholderPuzzle {
  gameId: string;
  date: string;
  edition: number;
  /** Units of progress needed to solve. */
  total: number;
}

export interface PlaceholderBoardState {
  filled: number;
  total: number;
  /** Bumped by shuffle so the canvas can show that something happened. */
  order: number;
}

export type PlaceholderMove = { kind: "advance" } | { kind: "shuffle" };

/**
 * How much one submit fills. Every game reaches its results card in eight
 * moves, so clicking through the prototype never feels broken.
 */
export const stepFor = (total: number) => Math.max(1, Math.ceil(total / 8));

function placeholderRules(
  gameId: string,
): GameRules<PlaceholderPuzzle, PlaceholderBoardState, PlaceholderMove> {
  return {
    gameId,
    version: 2,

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

    progress(board) {
      return { done: board.filled, total: board.total };
    },

    summary(_board, _puzzle, result) {
      return { share: [`${result.moveCount} moves`] };
    },
  };
}

function parsePlaceholderPuzzle(raw: unknown): PlaceholderPuzzle {
  const p = raw as Partial<PlaceholderPuzzle> | null;
  if (!p || typeof p !== "object") throw new Error("Puzzle must be an object");
  if (typeof p.total !== "number" || p.total < 1 || !Number.isInteger(p.total)) {
    throw new Error("`total` must be a positive whole number");
  }
  return {
    gameId: String(p.gameId ?? ""),
    date: String(p.date ?? ""),
    edition: Number(p.edition ?? 0),
    total: p.total,
  };
}

/** Wrap a placeholder lineup entry as a full module. */
export function placeholderGame(
  config: GameConfigInput,
): GameModule<PlaceholderPuzzle, PlaceholderBoardState, PlaceholderMove> {
  return {
    config,
    rules: placeholderRules(config.id),
    board: "placeholder",
    parsePuzzle: parsePlaceholderPuzzle,
    samplePuzzle: ({ gameId, date, edition }) => ({
      gameId,
      date,
      edition,
      total: config.progress.total,
    }),
    help: [
      [
        "Submit",
        `Placeholder engine — eight submits fill all ${config.progress.total} ${config.progress.unit}.`,
      ],
      ["Shuffle", "Re-orders the set without scoring."],
      ["Keyboard", "Return to submit, Space to shuffle."],
    ],
  };
}
