import { INSTALLED_GAMES } from "@/games";
import type { CoverFill, GameConfig, GameModule } from "@/games/types";
import { daysBetween, formatWeekday, type PuzzleDate } from "./date";

export type { CoverFill, GameConfig, GameModule } from "@/games/types";

/**
 * One place that knows what games exist. The hub, archive, stats, runtime and
 * (later) the admin all read from here, and this reads from `games/index.ts`,
 * so adding a game never touches this file.
 */

/**
 * Fills by position. The first card is the yellow one and the fourth the black
 * one; past five, games alternate the two neutral fills, so there is never a
 * second yellow or black card on screen however many games are installed.
 */
const FILL_SEQUENCE: CoverFill[] = ["accent", "tint", "paper", "ink", "photo"];
const fillAt = (index: number): CoverFill =>
  FILL_SEQUENCE[index] ?? (index % 2 ? "tint" : "paper");

export const MODULES: Record<string, GameModule> = Object.fromEntries(
  INSTALLED_GAMES.map((m) => [m.config.id, m]),
);

export const GAMES: Record<string, GameConfig> = Object.fromEntries(
  INSTALLED_GAMES.map((m, i) => [m.config.id, { ...m.config, fill: fillAt(i) }]),
);

/** Display order. The first game leads every surface. */
export const GAME_ORDER: string[] = INSTALLED_GAMES.map((m) => m.config.id);

export const FEATURED_GAME_ID = GAME_ORDER[0];

export const gameList = (): GameConfig[] => GAME_ORDER.map((id) => GAMES[id]);

/** The games running on `date` — all of them must be solved for it to count toward a streak. */
export const gamesOn = (date: PuzzleDate): string[] =>
  GAME_ORDER.filter((id) => date >= GAMES[id].archiveStart);

/** The games that are not today's headline, in hub order. */
export const supportingGames = (): GameConfig[] =>
  gameList().filter((g) => g.id !== FEATURED_GAME_ID);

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
