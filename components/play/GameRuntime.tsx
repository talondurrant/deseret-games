"use client";

import { useCallback } from "react";
import { PlayStoreProvider, usePlay, type PlayResult } from "@/lib/games/playStore";
import { getProfileStore } from "@/lib/games/profileStore";
import { saveResult } from "@/app/actions/results";
import { GAMES, MODULES } from "@/lib/games/registry";
import type { PuzzleDate } from "@/lib/games/date";
import type { NewsStory } from "@/lib/news";
import type { Challenge } from "@/lib/games/challenge";
import PlayScreen from "./PlayScreen";

/**
 * The single client entry point for a puzzle page. Everything above this is a
 * server component; everything below is interactive.
 *
 * Note the seam: the play store knows nothing about streaks, and the profile
 * store knows nothing about boards. They meet here, once, in onFinish.
 */
export default function GameRuntime({
  gameId,
  date,
  today,
  puzzle,
  news,
  isToday,
  challenge = null,
}: {
  gameId: string;
  date: PuzzleDate;
  today: PuzzleDate;
  /** Already validated by the module's `parsePuzzle` on the server. */
  puzzle: unknown;
  news: NewsStory[];
  isToday: boolean;
  msUntilNextDrop: number | null;
  /** A friend's result, when the page was opened from their share. */
  challenge?: Challenge | null;
}) {
  const { rules } = MODULES[gameId];
  const config = GAMES[gameId];

  const onFinish = useCallback(
    (result: PlayResult) => {
      // Archive replays shouldn't touch the streak.
      if (isToday) {
        getProfileStore(gameId).getState().record(date, result);
        // No-op for guests; for a signed-in reader, the account's copy.
        void saveResult({ gameId, date, ...result }).catch(() => {});
      }
      window.dispatchEvent(
        new CustomEvent("game:complete", { detail: { gameId, date, ...result } }),
      );
    },
    [gameId, date, isToday],
  );

  return (
    <PlayStoreProvider rules={rules} puzzle={puzzle} date={date} onFinish={onFinish}>
      <HydrationGate config={config}>
        <PlayScreen config={config} date={date} today={today} isToday={isToday} news={news} challenge={challenge} />
      </HydrationGate>
    </PlayStoreProvider>
  );
}

/**
 * Renders the board only once IndexedDB has been read, so a reader with a
 * half-finished puzzle never sees an empty grid flash to a filled one.
 * The skeleton keeps the canvas's dimensions to avoid layout shift.
 */
function HydrationGate({
  config,
  children,
}: {
  config: { canvas: { h: number } };
  children: React.ReactNode;
}) {
  const hydrated = usePlay<unknown, unknown, boolean>((s) => s.hydrated);
  if (!hydrated) {
    return (
      <div
        className="canvas-box"
        aria-busy="true"
        style={{ ["--canvas-h" as string]: `${config.canvas.h}px` }}
      />
    );
  }
  return <>{children}</>;
}
