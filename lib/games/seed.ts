import { addDays, daysBetween, type PuzzleDate } from "./date";
import { parseClock } from "./format";

/**
 * Seeded reader data.
 *
 * In production every number here arrives from an API: today's puzzle manifest,
 * archive status per date range, user stats. In the prototype it is a fixture,
 * so the screens carry the same weight of history the mocks show rather than
 * looking like a fresh install. Live local play is layered on top of it —
 * see `record.ts` — so anything you actually solve moves the real numbers.
 *
 * Figures are taken from the `2a` stats mock. Crossword is the one game the
 * mock's "By game" list omits; it sits at zero plays here, which keeps the
 * mock's 218 total honest and reads correctly for a metered game.
 */

/** Seeded history starts here; before this date the reader has no record. */
export const SEED_START: PuzzleDate = "2026-06-01";

/** Days the reader missed, per game. Everything else in range was solved. */
const SEED_MISSED: Record<string, PuzzleDate[]> = {
  beehive: [
    "2026-06-07",
    "2026-06-23",
    "2026-07-05",
    "2026-07-19",
    "2026-08-04",
    "2026-08-10",
    "2026-08-14",
    "2026-08-21",
  ],
  mini: ["2026-06-14", "2026-07-02", "2026-07-27", "2026-08-06", "2026-08-19"],
  sudoku: ["2026-06-03", "2026-06-17", "2026-07-08", "2026-07-22", "2026-08-11"],
  trivia: ["2026-07-13", "2026-08-17"],
  // Metered, and the reader has not subscribed — no seeded plays at all.
  crossword: [],
};

/** Games with no seeded history. Their archive reads empty until played. */
const SEED_UNPLAYED = new Set(["crossword"]);

export type DayStatus = "solved" | "missed" | "today" | "future" | "none";

/**
 * Seeded status for one game on one date, before live records are merged.
 * `none` means the date falls outside the reader's history entirely.
 */
export function seedDayStatus(
  gameId: string,
  date: PuzzleDate,
  today: PuzzleDate,
): DayStatus {
  if (date > today) return "future";
  if (date === today) return "today";
  if (date < SEED_START) return "none";
  if (SEED_UNPLAYED.has(gameId)) return "missed";
  // Utah Trivia is weekly — it only publishes on Mondays.
  if (gameId === "trivia" && daysBetween("2026-06-01", date) % 7 !== 0) return "none";
  return SEED_MISSED[gameId]?.includes(date) ? "missed" : "solved";
}

/** Seeded solve time, so archive rows and stats rows have something to show. */
export function seedSolveMs(gameId: string, date: PuzzleDate): number {
  const base = SEED_AVERAGE_MS[gameId] ?? 200_000;
  // Deterministic ±25% wobble from the date, so the same day always matches.
  const n = daysBetween(SEED_START, date);
  const wobble = 1 + (((n * 37) % 50) - 25) / 100;
  return Math.round(base * wobble);
}

export const SEED_AVERAGE_MS: Record<string, number> = {
  beehive: parseClock("3:24"),
  mini: parseClock("1:51"),
  crossword: parseClock("16:20"),
  sudoku: parseClock("7:12"),
  trivia: parseClock("2:40"),
};

/** The KPI quad on the stats screen, and the hub's streak meta. */
export const SEED_STATS = {
  currentStreak: 12,
  bestStreak: 41,
  totalSolved: 218,
  completionRate: 94,
};

/** The "By game" list. `score` replaces a time for games that are scored. */
export const SEED_BY_GAME: Record<string, { played: number; meta: string }> = {
  beehive: { played: 98, meta: "avg 3:24" },
  mini: { played: 76, meta: "avg 1:51" },
  crossword: { played: 0, meta: "not played yet" },
  sudoku: { played: 31, meta: "avg 7:12" },
  trivia: { played: 13, meta: "4.1 / 5" },
};

/** The one game the stats chart plots. The mock charts the Beehive. */
export const FEATURED_CHART_GAME = "beehive";

/**
 * The solve-time chart. Height is plotted as speed rather than duration, so a
 * faster solve is a taller bar and the personal best is the tallest — which is
 * how the mock reads it.
 */
export const SEED_CHART = {
  rangeLabel: "Last 30 days",
  startLabel: "Jul 26",
  bars: [
    "3:10",
    "3:55",
    "3:20",
    "4:10",
    "2:55",
    "4:20",
    "1:58",
    "3:35",
    "3:05",
    "3:50",
    "2:40",
    "3:08",
  ].map(parseClock),
  personalBestIndex: 6,
  personalBest: "1:58",
};

/** Percentile shown on the results card and the statewide callout. */
export const SEED_PERCENTILE = { today: "Top 8%", statewide: 92 };

/** Rows for "Jump back in" on the archive screen. */
export const SEED_JUMP_BACK_IN: Array<{
  gameId: string;
  date: PuzzleDate;
  filled?: number;
}> = [
  { gameId: "beehive", date: "2026-08-21", filled: 9 },
  { gameId: "crossword", date: "2026-08-14" },
];

/** "Read next" on the results card — editorial, not games. */
export const SEED_READ_NEXT = [
  { eyebrow: "Utah", hed: "The words Utahns look up most" },
  { eyebrow: "Magazine", hed: "Inside the making of a crossword" },
];

export const SEED_USER = {
  signedIn: true,
  initials: "JM",
  name: "Jordan M.",
  subscriber: false,
  freePuzzlesRemaining: 3,
};

export const NEWSLETTER = {
  label: "Newsletter",
  hed: "Puzzles in your inbox, 6 a.m. daily",
  cta: "Sign up",
  placeholder: "you@email.com",
};

export const SPONSOR_STRIP = {
  label: "Sponsored puzzle strip",
  hed: '"Presented by" treatment',
  deck: "One advertiser attached to a week of puzzles, rendered as an editorial strip rather than a banner.",
};

/** The deseret.com section links in the desktop utility strip. */
export const SITE_SECTIONS = [
  { label: "News", href: "https://www.deseret.com" },
  { label: "Magazine", href: "https://www.deseret.com/magazine" },
  { label: "Sports", href: "https://www.deseret.com/sports" },
  { label: "Games", href: "/" },
];

export const FOOTER_LINKS = [
  "How to play",
  "Puzzle submissions",
  "Advertise with us",
  "Subscribe",
];

/** Yesterday, for the play view's "Yesterday's answers" hint. */
export const yesterdayOf = (today: PuzzleDate) => addDays(today, -1);
