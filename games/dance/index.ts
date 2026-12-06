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
    rule: "Watch the flashes, then fly home to the hive one square per flash, only through open squares.",
    heroHed: "Follow the dance",
    heroDeck: "Each flash darkens the grid but leaves a way through. Remember what's open when, and fly to the hive without a bump.",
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
    generateDance(rngFrom(`dance-template:${ctx.date}`), { size: 7, routes: 2 }),
  help: [
    [
      "Watch",
      "The dance plays once for free: one flash for every square between the bee and the hive. Each flash blacks out part of the grid and leaves some squares open.",
    ],
    [
      "Plan",
      "Tap squares to draw the bee's route, one square at a time, up, down or sideways. Move 1 lands during flash 1, move 2 during flash 2, and so on — each step is numbered with its flash.",
    ],
    [
      "Fly",
      "Fly replays the flashes as the bee moves, one square per flash. Moving into a dark square bumps the bee: it stays put and the move is spent. After the last flash, the dance starts over.",
    ],
    ["Replays", "Watch the dance again whenever you like. Each replay adds one to your score."],
    ["Par", "One move per flash: a perfect flight never bumps. Your score is moves plus replays."],
  ],
};
