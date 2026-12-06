import { rngFrom } from "../shared/random";
import type { GameModule } from "../types";
import {
  generateHive,
  hiveRules,
  parseHivePuzzle,
  sizeForDate,
  type HiveBoard,
  type HiveMove,
  type HivePuzzle,
} from "./engine";

/** Hive — seal every cell of the comb in as few clicks as you can. */
export const hiveGame: GameModule<HivePuzzle, HiveBoard, HiveMove> = {
  config: {
    id: "hive",
    title: "Hive",
    shortTitle: "Hive",
    kicker: "Daily · No. {no}",
    stripKicker: "Daily",
    cadence: "Daily",
    rule: "Close the walls, fill the comb. Every cell sealed in as few clicks as you can.",
    heroHed: "Seal the comb",
    heroDeck: "Close walls until every cell fills with honey. The bees will help — if you let them.",
    gridMeta: "New today",
    listMeta: "Fill the comb · Beat par",
    avgLabel: "3 min average",
    access: "free",
    archiveStart: "2026-01-01",
    editionBase: 1,
    progress: { total: 36, unit: "cells" },
    canvas: { w: 358, h: 440 },
    replayLabel: "Replay",
  },
  rules: hiveRules("hive"),
  board: "hive",
  editor: "hive",
  parsePuzzle: parseHivePuzzle,
  samplePuzzle: (ctx) => generateHive(rngFrom(`hive:${ctx.date}`), sizeForDate(ctx.date)),
  template: (ctx) => generateHive(rngFrom(`hive:template:${ctx.date}`), { width: 6, height: 6 }),
  help: [
    ["Close a wall", "Tap the gap between two cells to close that wall. Each tap is a move."],
    ["The bees help", "When a cell has three closed sides, the fourth closes by itself — and that can set off its neighbours."],
    ["Fill the comb", "A cell sealed on all four sides fills with honey. Fill every cell to finish."],
    ["Par", "Par is the fewest moves that can do it. Moves are counted against it."],
    ["Chains", "Every cell one tap seals is a link in its chain. The first is worth 10, the second 20, the third 30 — so a tap that sets off a long cascade scores far more than sealing cells one by one."],
    ["Strategy", "Only spend a move on a wall that sits on a loop. A wall on no loop will close itself later — tapping it wastes a move."],
  ],
};
