/**
 * The one palette every game board and every piece of game art draws from.
 *
 * Plain hex rather than CSS custom properties so the same parts render in the
 * browser, on the server, and inside `next/og` image routes (which have no
 * stylesheet). The values are the brand tokens in `app/globals.css`, plus the
 * few in-between shades game art needs.
 */

export const INK = "#1e1e1e";
export const PAPER = "#ffffff";
export const HONEY = "#ffd217";
/** Honey a shade deeper — comb texture on a filled cell, a pressed state. */
export const HONEY_DEEP = "#e8b800";
/** A cell the reader can move into, or a half-filled one: honey, washed out. */
export const HONEY_PALE = "#ffeb99";
/** An empty tile: Gray 1. */
export const TILE = "#f2f2f2";
/** A rock: a tile two steps darker than an empty one. */
export const STONE = "#d4d4d4";
export const STONE_EDGE = "#b0b0b0";
export const FAINT = "rgba(0, 0, 0, 0.28)";
/** Too many: a flower touched more than it has petals. */
export const WARN = "#c62828";
export const WARN_PALE = "#fdecea";

/**
 * Art drawn on a coloured ground re-maps a few roles so it still reads. Board
 * play always uses `paper`; the cover art takes the fill of the card it sits on.
 */
export type ArtTone = "paper" | "accent" | "ink";

export interface Tone {
  /** Behind the tiles. `none` lets the card's own fill show through. */
  ground: string;
  tile: string;
  /** Filled / goal cells. */
  honey: string;
  honeyPale: string;
  /** The comb pressed into a honey cell. */
  comb: string;
  /** Lines and outlines. */
  line: string;
  /** Inside a petal or wing that isn't filled. */
  blank: string;
  stone: string;
  stoneEdge: string;
}

export const TONES: Record<ArtTone, Tone> = {
  paper: {
    ground: PAPER,
    tile: TILE,
    honey: HONEY,
    honeyPale: HONEY_PALE,
    comb: HONEY_DEEP,
    line: INK,
    blank: PAPER,
    stone: STONE,
    stoneEdge: STONE_EDGE,
  },
  // On the yellow card honey can't be yellow, so filled cells turn white.
  accent: {
    ground: "none",
    tile: "rgba(0, 0, 0, 0.08)",
    honey: PAPER,
    honeyPale: "rgba(255, 255, 255, 0.55)",
    comb: "rgba(0, 0, 0, 0.12)",
    line: INK,
    blank: PAPER,
    stone: "rgba(0, 0, 0, 0.18)",
    stoneEdge: "rgba(0, 0, 0, 0.3)",
  },
  ink: {
    ground: "none",
    tile: "rgba(255, 255, 255, 0.08)",
    honey: HONEY,
    honeyPale: "rgba(255, 210, 23, 0.4)",
    comb: HONEY_DEEP,
    line: PAPER,
    blank: INK,
    stone: "rgba(255, 255, 255, 0.2)",
    stoneEdge: "rgba(255, 255, 255, 0.35)",
  },
};
