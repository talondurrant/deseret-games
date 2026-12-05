import { addDays, daysBetween, weekdayIndex, type PuzzleDate } from "./date";
import { parseClock } from "./format";
import type { DayRecord } from "./profileStore";

/**
 * Fixtures: editorial placeholders the design needs (newsletter, sponsor
 * strip, read-next) and an optional demo history.
 *
 * Reader stats are always computed from real history (`stats.ts`). With
 * `NEXT_PUBLIC_DEMO_HISTORY=1`, `demoHistory` is layered underneath it, so the
 * screens carry the mocks' weight of history for a walkthrough — and anything
 * the reader actually plays still wins.
 */

export const DEMO_HISTORY = process.env.NEXT_PUBLIC_DEMO_HISTORY === "1";

/** How far back the demo reader's history goes. */
const DEMO_DAYS = 180;

/**
 * Days ago on which the demo reader played nothing at all. They shape the
 * section streak: 12 running now, a best of 41 — the mocks' figures — and they
 * are relative to today, so the demo reads the same whenever it's shown.
 */
const DEMO_DAYS_OFF = [13, 55, 97, 140];

/** Days ago each game was skipped on its own, on top of the days off. */
const DEMO_SKIPPED: Record<string, number[]> = {
  beehive: [3, 21, 34, 48, 77, 90, 118, 150],
  mini: [5, 9, 40, 66, 103, 131],
  sudoku: [2, 7, 18, 29, 61, 84, 112, 160],
  trivia: [35, 91],
};

const DEMO_AVERAGE: Record<string, string> = {
  beehive: "3:24",
  mini: "1:51",
  sudoku: "7:12",
  trivia: "2:40",
};

/**
 * A plausible record for one game, up to yesterday. Games the fixture doesn't
 * know (and the Crossword, left unplayed on purpose) get none. Utah Trivia is
 * weekly, so it only has Mondays.
 */
export function demoHistory(gameId: string, today: PuzzleDate): Record<PuzzleDate, DayRecord> {
  const skipped = DEMO_SKIPPED[gameId];
  if (!skipped) return {};
  const base = parseClock(DEMO_AVERAGE[gameId]);
  const history: Record<PuzzleDate, DayRecord> = {};

  for (let ago = DEMO_DAYS; ago >= 1; ago--) {
    const date = addDays(today, -ago);
    if (gameId === "trivia" && weekdayIndex(date) !== 1) continue;
    if (DEMO_DAYS_OFF.includes(ago) || skipped.includes(ago)) continue;
    // Deterministic ±25% wobble from the date, so the same day always matches.
    const n = daysBetween("2026-01-01", date);
    const wobble = 1 + (((n * 37) % 50) - 25) / 100;
    history[date] = { won: true, elapsedMs: Math.round(base * wobble), moveCount: 8 };
  }
  return history;
}

/** "Read next" on the results card — editorial, not games. */
export const SEED_READ_NEXT = [
  { eyebrow: "Utah", hed: "The words Utahns look up most" },
  { eyebrow: "Magazine", hed: "Inside the making of a crossword" },
];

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

