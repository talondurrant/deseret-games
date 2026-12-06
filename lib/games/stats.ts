import { addDays, daysBetween, type PuzzleDate } from "./date";
import type { DayRecord } from "./profileStore";

/**
 * Everything the stats surfaces show, computed from the reader's history and
 * nothing else. Pure functions over `gameId → date → DayRecord`, so the same
 * numbers come out whether the history is local, from the account, or the
 * demo overlay.
 */

export type Histories = Record<string, Record<PuzzleDate, DayRecord>>;

/**
 * - `solved` / `missed`: played, and won or not
 * - `open`: in the archive, not played yet — playable
 * - `today`, `future`; `none` is outside the archive entirely
 */
export type DayStatus = "solved" | "missed" | "open" | "today" | "future" | "none";

/**
 * Dates on which the reader solved every game that was running that day — the
 * days that count toward the streak. `gamesOn` says which games a date asks
 * for, so a game added later doesn't retroactively break older streaks.
 */
export function sweptDays(
  histories: Histories,
  gamesOn: (date: PuzzleDate) => string[],
): Set<PuzzleDate> {
  const dates = new Set<PuzzleDate>();
  for (const history of Object.values(histories)) {
    for (const [date, record] of Object.entries(history)) if (record.won) dates.add(date);
  }
  return new Set(
    [...dates].filter((date) => {
      const required = gamesOn(date);
      return required.length > 0 && required.every((id) => histories[id]?.[date]?.won);
    }),
  );
}

/**
 * The section-wide streak: consecutive days with every game solved. It is
 * still alive on a day the reader hasn't played yet — today only ends it once
 * it's over — so it counts back from yesterday until something is solved today.
 */
export function streaks(
  days: Set<PuzzleDate>,
  today: PuzzleDate,
): { current: number; best: number } {
  let current = 0;
  for (let d = days.has(today) ? today : addDays(today, -1); days.has(d); d = addDays(d, -1)) {
    current += 1;
  }

  let best = 0;
  let run = 0;
  let previous: PuzzleDate | null = null;
  for (const d of [...days].sort()) {
    run = previous && daysBetween(previous, d) === 1 ? run + 1 : 1;
    best = Math.max(best, run);
    previous = d;
  }

  return { current, best: Math.max(best, current) };
}

export interface GameSummary {
  played: number;
  solved: number;
  /** Mean solve time over wins, or null with none. */
  averageMs: number | null;
  bestMs: number | null;
}

export function summarizeGame(history: Record<PuzzleDate, DayRecord>): GameSummary {
  const records = Object.values(history);
  const wins = records.filter((r) => r.won).map((r) => r.elapsedMs);
  return {
    played: records.length,
    solved: wins.length,
    averageMs: wins.length ? Math.round(wins.reduce((a, b) => a + b, 0) / wins.length) : null,
    bestMs: wins.length ? Math.min(...wins) : null,
  };
}

/** The most recent solves of one game, oldest first, for the chart. */
export function recentSolves(
  history: Record<PuzzleDate, DayRecord>,
  limit: number,
): Array<{ date: PuzzleDate; ms: number }> {
  return Object.entries(history)
    .filter(([, r]) => r.won)
    .sort(([a], [b]) => (a < b ? -1 : 1))
    .slice(-limit)
    .map(([date, r]) => ({ date, ms: r.elapsedMs }));
}
