import type { GameModule } from "./types";
import { hiveGame } from "./hive";
import { danceGame } from "./dance";
import { scoutGame } from "./scout";
import { buzzGame } from "./buzz";

/**
 * Installed games, in display order. The first one is the hub's featured game.
 *
 * To add a game: create `games/<id>/` with an `index.ts` exporting its
 * `GameModule` and a `Board.tsx`, add the module here, and add its board to
 * `games/boards.ts` (and its editor, if it has one, to `games/editors.ts`, and
 * its how-to-play demo, if it has one, to `games/howto.tsx`).
 * Nothing else in the app needs to change.
 */
export const INSTALLED_GAMES: GameModule[] = [hiveGame, danceGame, scoutGame, buzzGame];
