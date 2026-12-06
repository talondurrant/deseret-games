import type { ComponentType } from "react";
import type { ArtProps } from "./shared/art/scene";
import { HiveCover, HiveMark } from "./hive/art";
import { DanceCover, DanceMark } from "./dance/art";
import { ScoutCover, ScoutMark } from "./scout/art";
import { BuzzCover, BuzzMark } from "./buzz/art";

/**
 * Each game's cover art and mark, keyed by game id. Drawn from the shared
 * parts in `games/shared/art`, so they match the boards. Plain SVG with no
 * hooks — safe on the server, in the browser, and in `next/og` images.
 *
 * A game without an entry falls back to a grey placeholder.
 */
export interface GameArtSet {
  /** A 7 × 3 slice of the board, 700 × 300 units. */
  Cover: ComponentType<ArtProps>;
  /** One 100 × 100 tile. */
  Mark: ComponentType<ArtProps>;
}

export const ART: Record<string, GameArtSet> = {
  hive: { Cover: HiveCover, Mark: HiveMark },
  dance: { Cover: DanceCover, Mark: DanceMark },
  scout: { Cover: ScoutCover, Mark: ScoutMark },
  buzz: { Cover: BuzzCover, Mark: BuzzMark },
};
