import { rngFrom } from "../shared/random";
import type { GameModule } from "../types";
import {
  generateScout,
  parseScoutPuzzle,
  scoutRules,
  sizeForDate,
  type ScoutBoard,
  type ScoutMove,
  type ScoutPuzzle,
} from "./engine";

/**
 * Scout: the reader is the scout bee, drawing a loop out from the hive and back
 * that the other bees can follow. See `engine.ts` for the payload format.
 */
export const scoutGame: GameModule<ScoutPuzzle, ScoutBoard, ScoutMove> = {
  config: {
    id: "scout",
    title: "Scout",
    shortTitle: "Scout",
    kicker: "Daily · No. {no}",
    stripKicker: "Daily",
    cadence: "Daily",
    rule: "Scout a trail from the hive through the meadow and home again. Every flower wants just so many visits.",
    heroHed: "Scout the meadow",
    heroDeck: "Draw one loop out from the hive and back. The flowers tell you how close to pass.",
    gridMeta: "New trail today",
    listMeta: "One loop · New today",
    avgLabel: "5 min average",
    access: "free",
    archiveStart: "2026-01-01",
    editionBase: 1,
    progress: { total: 6, unit: "flowers" },
    canvas: { w: 358, h: 400 },
    replayLabel: "Replay",
  },
  rules: scoutRules,
  board: "scout",
  editor: "scout",
  parsePuzzle: parseScoutPuzzle,
  samplePuzzle: (ctx) => generateScout(rngFrom(`scout:${ctx.date}`), sizeForDate(ctx.date)),
  template: (ctx) => generateScout(rngFrom(`scout:template:${ctx.date}`), { width: 7, height: 7 }),
  help: [
    [
      "Draw",
      "Drag from the hive through open meadow, one square at a time, or tap squares to step. Drag back to retrace, or tap the trail to cut it there.",
    ],
    [
      "Flowers",
      "A flower with three petals wants the trail beside it on exactly three sides. A bud with no petals wants to be left alone.",
    ],
    ["Obstacles", "Rocks and ponds can't be crossed, and neither can flowers."],
    [
      "Close the loop",
      "Bring the trail back into the hive. It can't cross itself or visit a square twice.",
    ],
    [
      "Tip",
      "Start with the flowers that leave the least choice: the threes and fours, and the buds that rule out their neighbors.",
    ],
  ],
};
