import { rngFrom } from "../shared/random";
import type { GameModule } from "../types";
import {
  buzzRules,
  generateBuzz,
  parseBuzzPuzzle,
  chainForDate,
  type BuzzBoard,
  type BuzzMove,
  type BuzzPuzzle,
} from "./engine";
import { CHAINS } from "./chains";

/**
 * Buzz: word math against the clock. A chain of sums from one solved key,
 * each harder than the last, three tries each. See `engine.ts` for the rules
 * and payload, `chains.ts` for the bank the daily stand-ins are drawn from.
 */
export const buzzGame: GameModule<BuzzPuzzle, BuzzBoard, BuzzMove> = {
  config: {
    id: "buzz",
    title: "Buzz",
    shortTitle: "Buzz",
    kicker: "Daily · No. {no}",
    stripKicker: "Daily",
    cadence: "Daily",
    rule: "A chain of word math: five sums, each built on the last and harder than it. Three tries apiece — and fast.",
    heroHed: "Follow the chain",
    heroDeck: "Human − adult = baby. Baby + cow = ? Five sums of word math, each built on the last — see where the chain ends up.",
    gridMeta: "New chain today",
    listMeta: "Word math · Five sums, harder each time",
    avgLabel: "2 min average",
    access: "free",
    archiveStart: "2026-01-01",
    editionBase: 1,
    progress: { total: 5, unit: "sums" },
    canvas: { w: 358, h: 440 },
    replayLabel: "Replay",
  },
  rules: buzzRules,
  board: "buzz",
  editor: "buzz",
  parsePuzzle: parseBuzzPuzzle,
  samplePuzzle: (ctx) => generateBuzz(rngFrom(`buzz:${ctx.date}`), chainForDate(ctx.date)),
  template: (ctx) => generateBuzz(rngFrom(`buzz:template:${ctx.date}`), CHAINS[0]),
  help: [
    ["The key", "Each day's chain starts from one solved sum: human − adult = baby."],
    [
      "Word math",
      "Add and take away meanings, not numbers. Baby + cow is a calf; cow + boy is a cowboy.",
    ],
    [
      "Harder as you go",
      "Five sums, easiest first. Each one can use the answers above it, so the chain wanders — from baby to bicep, say. The fifth is the hardest.",
    ],
    ["Type it in", "One tile per letter, so you always know how long the answer is. Press Enter to buzz in."],
    [
      "Three tries",
      "A miss shows a hint. A second fills in the first letter. A third fills in the answer, for no points.",
    ],
    ["Score", "3 points on the first try, 2 on the second, 1 on the third — plus a level bonus: +1 on the second sum, up to +4 on the fifth. A perfect run is 25. Then beat the clock."],
  ],
};
