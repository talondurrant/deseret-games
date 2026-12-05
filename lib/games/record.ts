"use client";

import { useEffect, useMemo, useState } from "react";
import { get as idbGet } from "idb-keyval";
import { getProfileStore, type ProfileState } from "./profileStore";
import { playKey } from "./storage";
import { GAME_ORDER, GAMES } from "./registry";
import {
  SEED_BY_GAME,
  SEED_STATS,
  seedDayStatus,
  seedSolveMs,
  type DayStatus,
} from "./seed";
import { addDays, weekdayIndex, type PuzzleDate } from "./date";

/**
 * The reader's record, as the views need it: seeded history with live local
 * play merged on top.
 *
 * Everything here renders seed-only until the profile stores report `hydrated`,
 * which is what keeps the server render and the first client render identical.
 * Once IndexedDB has been read, anything actually solved in this browser
 * overrides the fixture.
 */

export type GameHistory = ProfileState;

/**
 * Returns the store's own state object rather than a fresh copy, so its
 * identity is stable between updates and downstream memos actually memoize.
 */
export function useGameHistory(gameId: string): GameHistory {
  const store = getProfileStore(gameId);
  return store();
}

/**
 * All five games at once. The hooks are written out rather than mapped so the
 * hook order is statically obvious — the games are fixed, not data.
 */
export function useAllHistories(): Record<string, GameHistory> {
  const beehive = useGameHistory("beehive");
  const mini = useGameHistory("mini");
  const crossword = useGameHistory("crossword");
  const sudoku = useGameHistory("sudoku");
  const trivia = useGameHistory("trivia");

  return useMemo(
    () => ({ beehive, mini, crossword, sudoku, trivia }),
    [beehive, mini, crossword, sudoku, trivia],
  );
}

/**
 * Status of one game on one date. A live record always wins over the fixture;
 * today's cell keeps its `today` styling whether or not it has been solved.
 */
export function dayStatus(
  gameId: string,
  date: PuzzleDate,
  today: PuzzleDate,
  record: GameHistory | undefined,
): DayStatus {
  if (date > today) return "future";
  const live = record?.hydrated ? record.history[date] : undefined;
  if (date === today) return "today";
  if (live) return live.won ? "solved" : "missed";
  return seedDayStatus(gameId, date, today);
}

/** Solve time for a date, live if we have it, seeded otherwise. */
export function solveMs(
  gameId: string,
  date: PuzzleDate,
  record: GameHistory | undefined,
): number | null {
  const live = record?.hydrated ? record.history[date] : undefined;
  if (live) return live.won ? live.elapsedMs : null;
  return seedDayStatus(gameId, date, date) === "solved" ? seedSolveMs(gameId, date) : null;
}

export interface AggregateStats {
  currentStreak: number;
  bestStreak: number;
  totalSolved: number;
  completionRate: number;
  /** How many of today's games are done — the hub's "1 of 5 solved". */
  solvedToday: number;
  totalToday: number;
}

/**
 * The hub meta and the stats KPI quad. The seeded streak runs through
 * yesterday, so solving anything today extends it by one — which is why the
 * mock's hub reads "Streak 12" and its results card reads 13.
 */
export function useAggregateStats(today: PuzzleDate): AggregateStats {
  const records = useAllHistories();

  return useMemo(() => {
    let liveWins = 0;
    let solvedToday = 0;

    for (const id of GAME_ORDER) {
      const record = records[id];
      if (!record.hydrated) continue;
      for (const [date, day] of Object.entries(record.history)) {
        if (!day.won) continue;
        liveWins += 1;
        if (date === today) solvedToday += 1;
      }
    }

    const currentStreak = SEED_STATS.currentStreak + (solvedToday > 0 ? 1 : 0);

    return {
      currentStreak,
      bestStreak: Math.max(SEED_STATS.bestStreak, currentStreak),
      totalSolved: SEED_STATS.totalSolved + liveWins,
      // Completion needs a denominator only the API has; the fixture stands.
      completionRate: SEED_STATS.completionRate,
      solvedToday,
      totalToday: GAME_ORDER.length,
    };
  }, [records, today]);
}

/** Per-game "played / meta" rows for the stats screen. */
export function useByGame(): Array<{ id: string; played: number; meta: string }> {
  const records = useAllHistories();

  return useMemo(
    () =>
      GAME_ORDER.map((id) => {
        const seed = SEED_BY_GAME[id];
        const record = records[id];
        const liveWins = record.hydrated
          ? Object.values(record.history).filter((d) => d.won).length
          : 0;
        const played = seed.played + liveWins;
        return {
          id,
          played,
          meta: played === 0 ? "not played yet" : seed.meta,
        };
      }),
    [records],
  );
}

export interface WeekDay {
  date: PuzzleDate;
  solved: boolean;
  status: DayStatus;
}

/**
 * The seven-day strip shared by the mobile hub's "Your week" and the desktop
 * hub's "This week's archive". Monday-start, to match the mock's M T W T F S S
 * labels. A day counts as solved if any game was solved on it.
 */
export function useWeek(today: PuzzleDate): WeekDay[] {
  const records = useAllHistories();

  return useMemo(() => {
    // weekdayIndex is Sunday-based; shift so Monday leads.
    const offset = (weekdayIndex(today) + 6) % 7;
    const monday = addDays(today, -offset);

    return Array.from({ length: 7 }, (_, i) => {
      const date = addDays(monday, i);
      const solved = GAME_ORDER.some((id) => {
        const record = records[id];
        const live = record.hydrated ? record.history[date] : undefined;
        if (live) return live.won;
        return date < today && seedDayStatus(id, date, today) === "solved";
      });

      const status: DayStatus =
        date > today ? "future" : date === today ? "today" : solved ? "solved" : "missed";

      return { date, solved, status };
    });
  }, [records, today]);
}

// --- Peeking at saved play state -------------------------------------------

export interface PlayPeek {
  status: "unstarted" | "playing" | "won" | "lost";
  filled: number;
  total: number;
  elapsedMs: number;
}

/**
 * Read a saved play session without mounting its store. The hub and archive
 * both need to know "is this one half-finished?" for a row they aren't playing,
 * and standing up a full play store per row to find out would be absurd.
 */
export async function peekPlay(
  gameId: string,
  date: PuzzleDate,
): Promise<PlayPeek | null> {
  if (typeof indexedDB === "undefined") return null;
  try {
    const raw = await idbGet<string>(playKey(gameId, date));
    if (!raw) return null;
    const envelope = JSON.parse(raw) as {
      state?: {
        status?: PlayPeek["status"];
        board?: { filled?: number; total?: number };
        elapsedMs?: number;
      };
    };
    const state = envelope.state;
    if (!state?.status) return null;
    return {
      status: state.status,
      filled: state.board?.filled ?? 0,
      total: state.board?.total ?? GAMES[gameId]?.progress.total ?? 0,
      elapsedMs: state.elapsedMs ?? 0,
    };
  } catch {
    return null;
  }
}

/** Peek at several sessions at once, keyed `gameId:date`. */
export function usePlayPeeks(
  entries: Array<{ gameId: string; date: PuzzleDate }>,
): Record<string, PlayPeek> {
  const [peeks, setPeeks] = useState<Record<string, PlayPeek>>({});
  const key = entries.map((e) => `${e.gameId}:${e.date}`).join("|");

  useEffect(() => {
    let cancelled = false;
    void Promise.all(
      key
        .split("|")
        .filter(Boolean)
        .map(async (id) => {
          const [gameId, date] = id.split(":");
          return [id, await peekPlay(gameId, date)] as const;
        }),
    ).then((results) => {
      if (cancelled) return;
      const next: Record<string, PlayPeek> = {};
      for (const [id, peek] of results) if (peek) next[id] = peek;
      setPeeks(next);
    });
    return () => {
      cancelled = true;
    };
  }, [key]);

  return peeks;
}
