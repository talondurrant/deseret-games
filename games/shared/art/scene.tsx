import { S, Tile } from "./parts";
import type { Tone } from "./palette";

/**
 * Helpers for composing a game's cover art and mark out of the shared parts.
 *
 * A cover is a 7 × 3 slice of the game's own board (700 × 300 units), drawn
 * from the same tiles and parts the board plays with. A mark is one 100-unit
 * tile with the game's emblem on it.
 */

export const COVER = { cols: 7, rows: 3, w: 7 * S, h: 3 * S };

export interface ArtProps {
  tone: Tone;
}

/** Centre of cell (c, r). Fractions are fine: (2.5, 1) sits on a gutter. */
export const at = (c: number, r: number) => ({ x: c * S + S / 2, y: r * S + S / 2 });

/** Key for a cell in a `fills` map. */
export const key = (c: number, r: number) => `${c},${r}`;

/** The cover's tile field. `fills` overrides the tile colour cell by cell. */
export function Field({ tone, fills = {} }: { tone: Tone; fills?: Record<string, string> }) {
  const tiles = [];
  for (let r = 0; r < COVER.rows; r++) {
    for (let c = 0; c < COVER.cols; c++) {
      tiles.push(<Tile key={key(c, r)} x={c * S} y={r * S} fill={fills[key(c, r)] ?? tone.tile} />);
    }
  }
  return <g>{tiles}</g>;
}

/** The mark's single tile. */
export function MarkTile({ tone }: { tone: Tone }) {
  return <rect x={0} y={0} width={S} height={S} rx={18} fill={tone.tile} />;
}
