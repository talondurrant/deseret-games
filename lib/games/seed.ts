import { addDays, daysBetween, type PuzzleDate } from "./date";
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
  hive: [3, 21, 34, 48, 77, 90, 118, 150],
  dance: [5, 9, 40, 66, 103, 131],
  scout: [2, 7, 18, 29, 61, 84, 112, 160],
  buzz: [4, 11, 26, 38, 59, 73, 101, 125, 147],
};

const DEMO_AVERAGE: Record<string, string> = {
  hive: "2:48",
  dance: "1:51",
  scout: "5:12",
  buzz: "2:06",
};

/** A plausible record for one game, up to yesterday. Games the fixture doesn't know get none. */
export function demoHistory(gameId: string, today: PuzzleDate): Record<PuzzleDate, DayRecord> {
  const skipped = DEMO_SKIPPED[gameId];
  if (!skipped) return {};
  const base = parseClock(DEMO_AVERAGE[gameId]);
  const history: Record<PuzzleDate, DayRecord> = {};

  for (let ago = DEMO_DAYS; ago >= 1; ago--) {
    const date = addDays(today, -ago);
    if (DEMO_DAYS_OFF.includes(ago) || skipped.includes(ago)) continue;
    // Deterministic ±25% wobble from the date, so the same day always matches.
    const n = daysBetween("2026-01-01", date);
    const wobble = 1 + (((n * 37) % 50) - 25) / 100;
    history[date] = { won: true, elapsedMs: Math.round(base * wobble), moveCount: 8 };
  }
  return history;
}

/**
 * "Read next" on the results card — editorial, not games. `thumb` picks the
 * drawn stand-in for the story's photo (`components/ui/StoryThumb`).
 */
export const SEED_READ_NEXT = [
  { eyebrow: "Utah", hed: "The words Utahns look up most", thumb: "letters" },
  { eyebrow: "Utah", hed: "Why Utah is the Beehive State", thumb: "beehive" },
] as const;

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

