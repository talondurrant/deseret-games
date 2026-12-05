import type { GameRules } from "@/lib/games/playStore";
import type { PuzzleDate } from "@/lib/games/date";

/**
 * The contract every game implements.
 *
 * A game is a folder under `games/` exporting a `GameModule` from `index.ts`
 * (server-safe: no React, no browser APIs) and a default-exported board
 * component from `Board.tsx` (client). Installing it is two lines: add the
 * module to `games/index.ts` and its board to `games/boards.ts`.
 *
 * Nothing outside the game's folder knows the shape of its puzzle, board, or
 * moves. The chrome talks to it through `rules.progress`, `rules.summary`,
 * `help`, and the board component.
 */

/**
 * Cover-card fill. Assigned by position in the registry rather than chosen per
 * game, which keeps the handoff's rule true by construction however many games
 * are installed: never more than one yellow card and one black card on screen.
 */
export type CoverFill = "accent" | "paper" | "tint" | "ink" | "photo";

export interface GameConfig {
  id: string;
  /** Full editorial name. */
  title: string;
  /** Short form, for archive filter chips and tight rows. */
  shortTitle: string;
  /**
   * Cover-card kicker template. `{no}` resolves to the edition number and
   * `{weekday}` to the puzzle date's weekday.
   */
  kicker: string;
  /** The shorter kicker used on a collapsed 96pt strip. */
  stripKicker: string;
  /** "Daily" / "Weekly" — the second half of the hub hero's eyebrow. */
  cadence: string;
  /** The cover card's one-line rule of play. */
  rule: string;
  /** The newspaper-grid hero card is written tighter than the cover card. */
  heroHed: string;
  heroDeck: string;
  /** Status line under the name in the mobile hub grid. */
  gridMeta: string;
  /** Meta line in the desktop hub list and the play view's "Up next". */
  listMeta: string;
  /** Sits beside the cover card's CTA. */
  avgLabel: string;
  /** Set by the registry from the game's position. */
  fill: CoverFill;
  /** Free, metered, or subscriber-only. Not enforced in the prototype. */
  access: "free" | "metered" | "subscriber";
  /** Earliest puzzle in the archive — bounds the archive crawl and sitemap. */
  archiveStart: PuzzleDate;
  /** Edition number on `archiveStart`; the number advances one per day. */
  editionBase: number;
  /**
   * The unit progress is counted in ("words", "clues") and the typical total,
   * used where a row has no saved session to read the real total from.
   */
  progress: { total: number; unit: string };
  /**
   * Mobile canvas box height. Every game is min(520, 100vw - 32px) square on
   * desktop.
   */
  canvas: { w: number; h: number };
  /** Label on the primary CTA when the puzzle has already been solved. */
  replayLabel: string;
}

/** What a module author writes; the registry fills in the rest. */
export type GameConfigInput = Omit<GameConfig, "fill">;

export interface PuzzleContext {
  gameId: string;
  date: PuzzleDate;
  edition: number;
}

// The module's type parameters are erased at the registry boundary, where every
// game is held as `GameModule` — hence the `any` defaults.
/* eslint-disable @typescript-eslint/no-explicit-any */
export interface GameModule<Puzzle = any, Board = any, Move = any> {
  config: GameConfigInput;
  rules: GameRules<Puzzle, Board, Move>;
  /** Key into `games/boards.ts`. Games that share a board share a key. */
  board: string;
  /**
   * Validate an authored payload and return the typed puzzle the rules and
   * board receive. Throw an `Error` with a readable message if it is
   * malformed — the admin shows it verbatim. `ctx` carries what the payload
   * doesn't need to repeat: the game, the date, the edition number.
   */
  parsePuzzle(raw: unknown, ctx: PuzzleContext): Puzzle;
  /**
   * A payload to serve when nothing is published for a date. The prototype's
   * games generate one deterministically from the date, so there is always
   * something to play; omit it to make an unpublished date read as unpublished.
   */
  samplePuzzle?(ctx: PuzzleContext): unknown;
  /** The payload a new puzzle starts from in the admin. */
  template?(ctx: PuzzleContext): unknown;
  /**
   * Key into `games/editors.ts` for a purpose-built authoring UI. Without one,
   * the admin edits the payload as JSON.
   */
  editor?: string;
  /** How-to-play rows: `[label, copy]`. */
  help: Array<[label: string, copy: string]>;
}
/* eslint-enable @typescript-eslint/no-explicit-any */

/** Props for a game's admin editor: a controlled view of the payload. */
export interface EditorProps {
  config: GameConfig;
  value: unknown;
  onChange(value: unknown): void;
}

/** Props every board component receives. Read play state with `usePlay`. */
export interface BoardProps<Puzzle = unknown> {
  config: GameConfig;
  puzzle: Puzzle;
}
