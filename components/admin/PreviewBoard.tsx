"use client";

import { PlayStoreProvider, usePlay, usePlayProgress } from "@/lib/games/playStore";
import { GAMES, MODULES } from "@/lib/games/registry";
import { BOARDS } from "@/games/boards";
import type { PuzzleDate } from "@/lib/games/date";

/**
 * The real board, playing the puzzle being edited — with nothing saved. It
 * uses an ephemeral play store, so previewing never touches the admin's own
 * progress on that date, and never records a result or a streak.
 */
export default function PreviewBoard({
  gameId,
  date,
  puzzle,
  onReset,
}: {
  gameId: string;
  date: PuzzleDate;
  puzzle: unknown;
  onReset(): void;
}) {
  return (
    <PlayStoreProvider rules={MODULES[gameId].rules} puzzle={puzzle} date={date} ephemeral>
      <Preview gameId={gameId} puzzle={puzzle} onReset={onReset} />
    </PlayStoreProvider>
  );
}

function Preview({
  gameId,
  puzzle,
  onReset,
}: {
  gameId: string;
  puzzle: unknown;
  onReset(): void;
}) {
  const config = GAMES[gameId];
  const Board = BOARDS[MODULES[gameId].board];
  const status = usePlay<unknown, unknown, string>((s) => s.status);
  const moves = usePlay<unknown, unknown, number>((s) => s.moves.length);
  const { done, total } = usePlayProgress();

  return (
    <div>
      <div
        className="flex items-center justify-between pb-2"
        style={{
          fontFamily: "var(--font-ui)",
          fontWeight: 600,
          fontSize: 11,
          letterSpacing: "0.08em",
          textTransform: "uppercase",
          color: "var(--color-ink-2)",
        }}
      >
        <span>
          {status === "won"
            ? `Solved in ${moves} moves`
            : status === "lost"
              ? `Lost after ${moves} moves`
              : `${done} / ${total} ${config.progress.unit}`}
        </span>
        <button type="button" onClick={onReset} className="link-meta">
          Restart
        </button>
      </div>
      {/* The board's own keyboard handling is live here, as it is for readers. */}
      <div className="pb-4" style={{ border: "1px solid var(--hair-14)" }}>
        <Board config={config} puzzle={puzzle} />
      </div>
    </div>
  );
}
