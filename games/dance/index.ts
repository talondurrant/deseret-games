import { rngFrom } from "../shared/random";
import type { GameModule } from "../types";
import {
  dailySpec,
  danceRules,
  generateDance,
  parseDancePuzzle,
  type DanceBoard,
  type DanceMove,
  type DancePuzzle,
} from "./engine";

/**
 * Dance: watch the waggle dance, then fly the bee home to the hive from
 * memory. Server-safe; the board and editor live in `Board.tsx` and
 * `Editor.tsx`.
 */
export const danceGame: GameModule<DancePuzzle, DanceBoard, DanceMove> = {
  config: {
    id: "dance",
    title: "Dance",
    shortTitle: "Dance",
    kicker: "Daily · No. {no}",
    stripKicker: "Daily",
    cadence: "Daily",
    rule: "Watch the waggle dance, then fly home to the hive from memory. Fewest moves wins.",
    heroHed: "Follow the dance",
    heroDeck: "A scout bee shows the way in. Remember the turns and fly to the hive in as few moves as you can.",
    gridMeta: "New today",
    listMeta: "Memory · Harder by Saturday",
    avgLabel: "3 min average",
    access: "free",
    archiveStart: "2026-01-01",
    editionBase: 1,
    progress: { total: 3, unit: "moves" },
    canvas: { w: 358, h: 440 },
    replayLabel: "Replay",
  },
  rules: danceRules("dance"),
  board: "dance",
  editor: "dance",
  parsePuzzle: parseDancePuzzle,
  samplePuzzle: (ctx) => generateDance(rngFrom(`dance:${ctx.date}`), dailySpec(ctx.date)),
  template: (ctx) =>
    generateDance(rngFrom(`dance-template:${ctx.date}`), { size: 7, flashes: 3, density: 0.22 }),
  help: [
    [
      "Watch",
      "The dance plays once for free. Each flash shows the cells you can't fly through on that move: Move 1, Move 2, and so on.",
    ],
    [
      "Plan",
      "Tap cells to draw the bee's path, one square at a time, up, down or sideways. Tap the last cell again to take it back.",
    ],
    [
      "Fly",
      "Fly sends the bee along the path. A blocked cell stops it where it stands; reaching the hive wins. After the last flash, the dance starts over.",
    ],
    ["Replays", "Watch the dance again whenever you like. Each replay adds one to your score."],
    ["Par", "The fewest moves that reach the hive. Your score is moves plus replays."],
  ],
};
