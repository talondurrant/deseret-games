"use client";

import Image from "next/image";
import { usePlay } from "@/lib/games/playStore";
import type { PlaceholderBoardState, PlaceholderMove } from "@/lib/games/rules";
import type { GameConfig } from "@/lib/games/registry";

/**
 * The game canvas — the one region the handoff leaves unresolved, and the one
 * region nothing else may intersect. Until a real engine exists this renders
 * the placeholder marks plus the stand-in engine's own progress, so pressing
 * Submit visibly changes the board rather than only the strip above it.
 */
export default function PlaceholderBoard({ config }: { config: GameConfig }) {
  const board = usePlay<PlaceholderBoardState, PlaceholderMove, PlaceholderBoardState>(
    (s) => s.board,
  );

  return (
    <div
      className="canvas-box flex flex-col items-center justify-center gap-2"
      style={{ ["--canvas-h" as string]: `${config.canvas.h}px` }}
    >
      <Image
        src="/brand/beehive-black.png"
        alt=""
        aria-hidden
        width={44}
        height={44}
        style={{ opacity: 0.12, width: 44, height: "auto" }}
      />
      <div
        style={{
          marginTop: 4,
          fontFamily: "var(--font-ui)",
          fontWeight: 600,
          fontSize: 10,
          letterSpacing: "0.2em",
          textTransform: "uppercase",
          color: "var(--color-mute)",
        }}
      >
        Game canvas
      </div>
      <div
        style={{
          fontFamily: "var(--font-ui)",
          fontWeight: 400,
          fontSize: 12,
          color: "var(--color-faint)",
        }}
      >
        <span className="lg:hidden">
          {config.canvas.w} × {config.canvas.h}
        </span>
        <span className="hidden lg:inline">max 520 × 520, centered</span>
        {" · engine owns this box"}
      </div>

      {/* The stand-in engine's state, so the box is not inert. */}
      <div
        className="mt-4 flex items-center gap-1.5"
        aria-label={`${board.filled} of ${board.total} ${config.progress.unit} filled`}
      >
        {Array.from({ length: Math.min(board.total, 16) }, (_, i) => {
          const step = board.total / Math.min(board.total, 16);
          const filled = board.filled >= (i + 1) * step;
          return (
            <span
              key={i}
              style={{
                width: 10,
                height: 10,
                background: filled ? "var(--color-ink)" : "transparent",
                border: filled ? "none" : "1px solid var(--hair)",
              }}
            />
          );
        })}
      </div>
      {board.order > 0 && (
        <div
          style={{
            fontFamily: "var(--font-ui)",
            fontSize: 11,
            color: "var(--color-faint)",
          }}
        >
          Shuffled {board.order}×
        </div>
      )}
    </div>
  );
}
