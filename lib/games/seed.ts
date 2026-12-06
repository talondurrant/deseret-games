import { addDays, daysBetween, type PuzzleDate } from "./date";
import { parseClock } from "./format";
import type { DayRecord } from "./profileStore";

/**
 * Fixtures: editorial placeholders the design needs (newsletter, sponsor
 * strip) and an optional demo history.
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
 * Days ago on which the demo reader played nothing at all, and the days each
 * game was skipped on its own. Either breaks the section streak (it needs every
 * game solved), so together they shape it: 12 running now, a best of 41 (days
 * 14–54) — the mocks' figures. Relative to today, so the demo reads the same
 * whenever it's shown.
 */
const DEMO_DAYS_OFF = [13, 55, 97, 140];

/** Days ago each game was skipped on its own, on top of the days off. */
const DEMO_SKIPPED: Record<string, number[]> = {
  hive: [77, 118, 160],
  dance: [118],
  scout: [77, 160, 172],
  buzz: [77, 118, 172],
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

