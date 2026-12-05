import type { GameModule } from "./types";
import { PLACEHOLDER_LINEUP } from "./placeholder/lineup";

/**
 * Installed games, in display order. The first one is the hub's featured game.
 *
 * To add a game: create `games/<id>/` with an `index.ts` exporting its
 * `GameModule` and a `Board.tsx`, add the module here, and add its board to
 * `games/boards.ts`. Nothing else in the app needs to change.
 */
export const INSTALLED_GAMES: GameModule[] = [...PLACEHOLDER_LINEUP];
