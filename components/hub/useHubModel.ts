"use client";

import { useMemo } from "react";
import { gameList, type GameConfig } from "@/lib/games/registry";
import { useAggregateStats, useAllHistories, usePlayPeeks, useWeek } from "@/lib/games/record";
import { formatShortClock } from "@/lib/games/format";
import type { PuzzleDate } from "@/lib/games/date";

/**
 * Everything both hub layouts need, resolved once. The mobile grid and the
 * desktop grid show the same games in the same states — only the
 * composition differs — so the model has no business being computed twice.
 */

export type GameStatus = "new" | "in_progress" | "solved";

export interface HubGame {
  config: GameConfig;
  status: GameStatus;
  /** Status line for the mobile grid cell. */
  gridMeta: string;
  /** Meta line for the desktop list row and the play view's "Up next". */
  listMeta: string;
  ctaLabel: string;
  filled: number;
  /** Elapsed time, once solved. */
  solveMs: number | null;
}

/** One of the day's finished puzzles, as the day's share recap needs it. */
export interface DayResult {
  config: GameConfig;
  won: boolean;
  elapsedMs: number;
  /** The game's share lines, from its saved session; empty if none was saved here. */
  share: string[];
}

export function useHubModel(today: PuzzleDate) {
  const games = gameList();
  const histories = useAllHistories();
  const stats = useAggregateStats(today);
  const week = useWeek(today);

  const peeks = usePlayPeeks(
    useMemo(() => games.map((g) => ({ gameId: g.id, date: today })), [games, today]),
  );

  const model = useMemo<HubGame[]>(
    () =>
      games.map((config) => {
        const record = histories[config.id];
        const live = record?.hydrated ? record.history[today] : undefined;
        const peek = peeks[`${config.id}:${today}`];

        if (live?.won) {
          const time = formatShortClock(live.elapsedMs);
          return {
            config,
            status: "solved",
            gridMeta: `Solved in ${time}`,
            listMeta: `Solved in ${time}`,
            ctaLabel: config.replayLabel,
            filled: config.progress.total,
            solveMs: live.elapsedMs,
          };
        }

        if (peek && peek.status === "playing" && peek.filled > 0) {
          const progress = `${peek.filled} of ${peek.total} ${config.progress.unit}`;
          return {
            config,
            status: "in_progress",
            gridMeta: `Unfinished · ${peek.filled} of ${peek.total}`,
            listMeta: `Unfinished · ${progress}`,
            ctaLabel: "Resume",
            filled: peek.filled,
            solveMs: null,
          };
        }

        return {
          config,
          status: "new",
          gridMeta: config.gridMeta,
          listMeta: config.listMeta,
          ctaLabel: "Play",
          filled: 0,
          solveMs: null,
        };
      }),
    [games, histories, peeks, today],
  );

  // Every puzzle finished today, won or lost, in hub order — the day's recap.
  const finished = useMemo<DayResult[]>(
    () =>
      games.flatMap((config) => {
        const record = histories[config.id];
        const played = record?.hydrated ? record.history[today] : undefined;
        if (!played) return [];
        return [
          {
            config,
            won: played.won,
            elapsedMs: played.elapsedMs,
            share: peeks[`${config.id}:${today}`]?.share ?? [],
          },
        ];
      }),
    [games, histories, peeks, today],
  );

  // Where the streak prompt sends the reader: back to a half-finished puzzle,
  // else the first one not yet solved.
  const next =
    model.find((g) => g.status === "in_progress") ??
    model.find((g) => g.status === "new") ??
    null;
  // From the model rather than `stats`, so it agrees with the badges on screen.
  const allSolved = model.every((g) => g.status === "solved");

  return { all: model, next, allSolved, finished, stats, week };
}
