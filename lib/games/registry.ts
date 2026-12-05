import type { GameRules } from "./playStore";
import { placeholderRules, type PlaceholderPuzzle } from "./rules";
import { daysBetween, formatWeekday, type PuzzleDate } from "./date";

/**
 * One place that knows what games exist. The hub, archive, sitemap,
 * revalidation webhook, and runtime all read from here so adding a game is a
 * single edit.
 *
 * Everything the chrome renders — kicker, rule of play, cover-card fill,
 * progress unit — lives on the config rather than in the views, because the
 * handoff treats those four card slots as one system across five games.
 */

/**
 * Cover-card fill. Assignments are fixed per game rather than computed, which
 * is what keeps the handoff's rule true by construction: never more than one
 * yellow card and one black card on screen at once.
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
  fill: CoverFill;
  /** Free, metered, or subscriber-only. Drives the paywall gate on the page. */
  access: "free" | "metered" | "subscriber";
  /** Earliest puzzle in the archive — bounds the archive crawl and sitemap. */
  archiveStart: PuzzleDate;
  /** Edition number on `archiveStart`; the number advances one per day. */
  editionBase: number;
  /** Drives the progress strip: "14 / 32 WORDS". */
  progress: { total: number; unit: string };
  /**
   * Mobile canvas box. Only the Beehive's 358 × 430 is specified in the
   * handoff; the rest are square, and every game is min(520, 100vw - 32px)
   * square on desktop.
   */
  canvas: { w: number; h: number };
  /** Label on the primary CTA when the puzzle has already been solved. */
  replayLabel: string;
}

export const GAMES: Record<string, GameConfig> = {
  beehive: {
    id: "beehive",
    title: "The Beehive",
    shortTitle: "Beehive",
    kicker: "Daily · No. {no}",
    stripKicker: "Daily",
    cadence: "Daily",
    rule: "Six letters. One hive. How many words can you build before the swarm settles?",
    heroHed: "Six letters, one hive",
    heroDeck: "Build as many words as you can before the swarm settles.",
    gridMeta: "New today",
    listMeta: "Six letters · New today",
    avgLabel: "4 min average",
    fill: "accent",
    access: "free",
    archiveStart: "2026-01-01",
    // Chosen so 2026-08-24 reads No. 412, as the mocks do; it advances daily.
    editionBase: 177,
    progress: { total: 32, unit: "words" },
    canvas: { w: 358, h: 430 },
    replayLabel: "Replay",
  },
  mini: {
    id: "mini",
    title: "Mini Crossword",
    shortTitle: "Mini",
    kicker: "Quick · 5×5",
    stripKicker: "Quick · 5×5",
    cadence: "Daily",
    rule: "Under two minutes, most days.",
    heroHed: "Five by five",
    heroDeck: "A five-by-five crossword. Most solvers finish in under two minutes.",
    gridMeta: "5×5 grid",
    listMeta: "5×5 · Two minutes",
    avgLabel: "2 min average",
    fill: "tint",
    access: "free",
    archiveStart: "2026-01-01",
    editionBase: 1,
    progress: { total: 10, unit: "clues" },
    canvas: { w: 358, h: 358 },
    replayLabel: "Replay",
  },
  crossword: {
    id: "crossword",
    title: "Crossword",
    shortTitle: "Crossword",
    kicker: "Classic · {weekday}",
    stripKicker: "Classic",
    cadence: "Daily",
    rule: "The full 15×15, edited in Salt Lake. Hardest on Saturday.",
    heroHed: "The full fifteen",
    heroDeck: "The full 15×15, edited in Salt Lake. Hardest on Saturday.",
    gridMeta: "15×15 grid",
    listMeta: "15×15 · New today",
    avgLabel: "18 min average",
    fill: "paper",
    access: "metered",
    archiveStart: "2026-01-01",
    editionBase: 1,
    progress: { total: 76, unit: "clues" },
    canvas: { w: 358, h: 358 },
    replayLabel: "Replay",
  },
  sudoku: {
    id: "sudoku",
    title: "Sudoku",
    shortTitle: "Sudoku",
    kicker: "Evening · Three levels",
    stripKicker: "Evening",
    cadence: "Daily",
    rule: "Nine by nine, no guessing required. Easy through hard.",
    heroHed: "Nine by nine",
    heroDeck: "No guessing required. Easy through hard.",
    gridMeta: "3 levels",
    listMeta: "Easy, medium, hard",
    avgLabel: "7 min average",
    fill: "ink",
    access: "free",
    archiveStart: "2026-01-01",
    editionBase: 1,
    progress: { total: 51, unit: "squares" },
    canvas: { w: 358, h: 358 },
    replayLabel: "Replay",
  },
  trivia: {
    id: "trivia",
    title: "Utah Trivia",
    shortTitle: "Trivia",
    kicker: "Weekly · From the news",
    stripKicker: "Weekly",
    cadence: "Weekly",
    rule: "Five questions drawn from this week's reporting.",
    heroHed: "Five from the news",
    heroDeck: "Five questions drawn from this week's reporting.",
    gridMeta: "5 questions",
    listMeta: "5 questions from this week",
    avgLabel: "3 min average",
    fill: "photo",
    access: "free",
    archiveStart: "2026-01-01",
    editionBase: 1,
    progress: { total: 5, unit: "questions" },
    canvas: { w: 358, h: 358 },
    replayLabel: "Play again",
  },
};

/**
 * Display order. The Beehive leads every surface — it is the day's headline
 * game and the only card allowed to take the yellow fill.
 */
export const GAME_ORDER = ["beehive", "mini", "crossword", "sudoku", "trivia"] as const;

export const FEATURED_GAME_ID = "beehive";

export const gameList = (): GameConfig[] => GAME_ORDER.map((id) => GAMES[id]);

/** The four games that are not today's headline, in hub order. */
export const supportingGames = (): GameConfig[] =>
  gameList().filter((g) => g.id !== FEATURED_GAME_ID);

/** Rules are plain functions — safe to import on the server for validation. */
export const RULES: Record<string, GameRules<PlaceholderPuzzle, unknown, unknown>> =
  Object.fromEntries(GAME_ORDER.map((id) => [id, placeholderRules(id)])) as Record<
    string,
    GameRules<PlaceholderPuzzle, unknown, unknown>
  >;

/** Edition number for a given puzzle date, advancing one per day. */
export function editionNumber(config: GameConfig, date: PuzzleDate): number {
  return config.editionBase + daysBetween(config.archiveStart, date);
}

/** Resolve a kicker template against a date. Rendered uppercase by the view. */
export function resolveKicker(
  config: GameConfig,
  date: PuzzleDate,
  variant: "full" | "strip" = "full",
): string {
  const template = variant === "strip" ? config.stripKicker : config.kicker;
  return template
    .replace("{no}", String(editionNumber(config, date)))
    .replace("{weekday}", formatWeekday(date));
}
