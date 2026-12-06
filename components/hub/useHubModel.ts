"use client";

import { useMemo } from "react";
import { gameList, type GameConfig } from "@/lib/games/registry";
import { useAggregateStats, useAllHistories, usePlayPeeks, useWeek } from "@/lib/games/record";
import { formatShortClock } from "@/lib/games/format";
import type { PuzzleDate } from "@/lib/games/date";

/**
 * Everything both hub layouts need, resolved once. The mobile grid and the
 * desktop list show the same five games in the same states — only the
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

  const featured = model[0];
  const supporting = model.slice(1);
  // From the model rather than `stats`, so it agrees with the badges on screen.
  const allSolved = model.every((g) => g.status === "solved");

  return { featured, supporting, all: model, allSolved, stats, week };
}

/** "Three days solved. Keep the streak alive." — written from the live week. */
export function weekClosingLine(solvedDays: number): string {
  const words = ["No", "One", "Two", "Three", "Four", "Five", "Six", "Seven"];
  if (solvedDays === 0) return "Nothing solved yet. Start the week.";
  const day = solvedDays === 1 ? "day" : "days";
  return `${words[solvedDays]} ${day} solved. Keep the streak alive.`;
}
