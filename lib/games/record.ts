"use client";

import { useEffect, useMemo, useState, useSyncExternalStore } from "react";
import { get as idbGet, keys as idbKeys } from "idb-keyval";
import { getProfileStore, streaksFrom, type ProfileState } from "./profileStore";
import { playKey } from "./storage";
import { FEATURED_GAME_ID, GAME_ORDER, GAMES, gamesOn } from "./registry";
import { DEMO_HISTORY, demoHistory } from "./seed";
import {
  recentSolves,
  sweptDays,
  streaks,
  summarizeGame,
  type DayStatus,
  type GameSummary,
} from "./stats";
import { addDays, currentPuzzleDate, weekdayIndex, type PuzzleDate } from "./date";

/**
 * The reader's record, as the views need it. Every number on the hub, stats,
 * archive and results screens comes from here, and everything here comes from
 * the profile stores — this browser's play, plus the account's once synced.
 *
 * Until the stores report `hydrated`, histories read as empty, which keeps the
 * server render and the first client render identical.
 */

export type GameHistory = ProfileState;
export type { DayStatus } from "./stats";

const UNHYDRATED: GameHistory = {
  history: {},
  currentStreak: 0,
  maxStreak: 0,
  lastPlayed: null,
  hydrated: false,
};

/** What the server and the hydrating client render: nothing read yet. */
const SERVER_SNAPSHOT: Record<string, GameHistory> = Object.fromEntries(
  GAME_ORDER.map((id) => [id, UNHYDRATED]),
);

function subscribeAll(onChange: () => void): () => void {
  const unsubscribe = GAME_ORDER.map((id) => getProfileStore(id).subscribe(onChange));
  return () => unsubscribe.forEach((u) => u());
}

/**
 * With the demo flag on, the fixture history sits underneath the real one:
 * anything actually played wins, and streaks are recomputed over the union.
 */
function withDemo(gameId: string, state: GameHistory): GameHistory {
  if (!DEMO_HISTORY || !state.hydrated) return state;
  const history = { ...demoHistory(gameId, currentPuzzleDate()), ...state.history };
  return { ...state, history, ...streaksFrom(history) };
}

/**
 * Rebuilt only when some store's state object changes, so the snapshot's
 * identity is stable between updates and downstream memos actually memoize.
 */
let cached: { states: GameHistory[]; value: Record<string, GameHistory> } | null = null;

function snapshotAll(): Record<string, GameHistory> {
  const states = GAME_ORDER.map((id) => getProfileStore(id).getState() as GameHistory);
  if (cached && states.every((state, i) => state === cached!.states[i])) return cached.value;
  cached = {
    states,
    value: Object.fromEntries(GAME_ORDER.map((id, i) => [id, withDemo(id, states[i])])),
  };
  return cached.value;
}

/** Every installed game's history, keyed by game id. */
export function useAllHistories(): Record<string, GameHistory> {
  return useSyncExternalStore(subscribeAll, snapshotAll, () => SERVER_SNAPSHOT);
}

/** Status of one game on one date, for the archive calendar. */
export function dayStatus(
  gameId: string,
  date: PuzzleDate,
  today: PuzzleDate,
  record: GameHistory | undefined,
): DayStatus {
  if (date > today) return "future";
  if (date === today) return "today";
  if (date < GAMES[gameId].archiveStart) return "none";
  const played = record?.history[date];
  if (played) return played.won ? "solved" : "missed";
  return "open";
}

export interface AggregateStats {
  currentStreak: number;
  bestStreak: number;
  totalSolved: number;
  /** Solved ÷ played, as a whole percent; null before anything is played. */
  completionRate: number | null;
  /** How many of today's games are done — the hub's "1 of 5 solved". */
  solvedToday: number;
  totalToday: number;
}

/** The hub meta, the hub record panel, the stats KPI quad. */
export function useAggregateStats(today: PuzzleDate): AggregateStats {
  const records = useAllHistories();

  return useMemo(() => {
    const histories = Object.fromEntries(GAME_ORDER.map((id) => [id, records[id].history]));
    const days = sweptDays(histories, gamesOn);
    const { current, best } = streaks(days, today);

    let played = 0;
    let solved = 0;
    let solvedToday = 0;
    for (const id of GAME_ORDER) {
      const summary = summarizeGame(histories[id]);
      played += summary.played;
      solved += summary.solved;
      if (histories[id][today]?.won) solvedToday += 1;
    }

    return {
      currentStreak: current,
      bestStreak: best,
      totalSolved: solved,
      completionRate: played ? Math.round((solved / played) * 100) : null,
      solvedToday,
      totalToday: GAME_ORDER.length,
    };
  }, [records, today]);
}

/** Per-game summaries for the stats screen's "By game" list. */
export function useByGame(): Array<{ id: string } & GameSummary> {
  const records = useAllHistories();
  return useMemo(
    () => GAME_ORDER.map((id) => ({ id, ...summarizeGame(records[id].history) })),
    [records],
  );
}

/** The featured game's latest solves, for the stats chart. */
export function useSolveChart(limit = 12) {
  const records = useAllHistories();
  return useMemo(
    () => ({
      gameId: FEATURED_GAME_ID,
      bars: recentSolves(records[FEATURED_GAME_ID].history, limit),
      summary: summarizeGame(records[FEATURED_GAME_ID].history),
    }),
    [records, limit],
  );
}

export interface WeekDay {
  date: PuzzleDate;
  /** Every game solved — the day counts toward the streak. */
  solved: boolean;
  /** How many of the games were solved, for drawing partial days. */
  solvedCount: number;
  status: DayStatus;
}

/**
 * The seven-day strip in the hub's streak prompt. Monday-start, to match the
 * M T W T F S S labels. A day counts as solved only once every game is.
 */
export function useWeek(today: PuzzleDate): WeekDay[] {
  const records = useAllHistories();

  return useMemo(() => {
    // weekdayIndex is Sunday-based; shift so Monday leads.
    const offset = (weekdayIndex(today) + 6) % 7;
    const monday = addDays(today, -offset);

    return Array.from({ length: 7 }, (_, i) => {
      const date = addDays(monday, i);
      const required = gamesOn(date);
      const solvedCount = required.filter((id) => records[id].history[date]?.won).length;
      const solved = required.length > 0 && solvedCount === required.length;
      const status: DayStatus =
        date > today ? "future" : date === today ? "today" : solved ? "solved" : "missed";
      return { date, solved, solvedCount, status };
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
        progress?: { done?: number; total?: number };
        elapsedMs?: number;
      };
    };
    const state = envelope.state;
    if (!state?.status) return null;
    return {
      status: state.status,
      filled: state.progress?.done ?? 0,
      total: state.progress?.total ?? GAMES[gameId]?.progress.total ?? 0,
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

export interface Unfinished {
  gameId: string;
  date: PuzzleDate;
  filled: number;
  total: number;
}

/**
 * Puzzles started in this browser and not finished, newest first — the
 * archive's "Jump back in". Read from the saved play sessions themselves.
 */
export function useUnfinished(limit = 3): Unfinished[] | null {
  const [rows, setRows] = useState<Unfinished[] | null>(null);

  useEffect(() => {
    if (typeof indexedDB === "undefined") return;
    let cancelled = false;
    void (async () => {
      const all: IDBValidKey[] = await idbKeys().catch(() => []);
      const keys = all.filter(
        (k): k is string => typeof k === "string" && k.startsWith("play:"),
      );
      const found: Unfinished[] = [];
      for (const key of keys) {
        const [, gameId, date] = key.split(":");
        if (!GAMES[gameId] || !date) continue;
        const peek = await peekPlay(gameId, date);
        if (peek?.status === "playing" && peek.filled > 0) {
          found.push({ gameId, date, filled: peek.filled, total: peek.total });
        }
      }
      found.sort((a, b) => (a.date < b.date ? 1 : -1));
      if (!cancelled) setRows(found.slice(0, limit));
    })();
    return () => {
      cancelled = true;
    };
  }, [limit]);

  return rows;
}
