"use client";

import { useCallback, useEffect } from "react";
import Image from "next/image";
import { usePlay } from "@/lib/games/playStore";
import type { BoardProps } from "../types";
import type { PlaceholderBoardState, PlaceholderMove } from "./engine";

/**
 * The placeholder canvas plus its own controls. A board owns everything inside
 * the play area — the canvas, its buttons, and its keyboard — because what
 * those are is different for every game.
 */
export default function PlaceholderBoard({ config }: BoardProps) {
  const board = usePlay<PlaceholderBoardState, PlaceholderMove, PlaceholderBoardState>(
    (s) => s.board,
  );
  const play = usePlay<PlaceholderBoardState, PlaceholderMove, (m: PlaceholderMove) => void>(
    (s) => s.play,
  );

  const submit = useCallback(() => play({ kind: "advance" }), [play]);
  const shuffle = useCallback(() => play({ kind: "shuffle" }), [play]);

  // Return submits, Space shuffles. Guarded so the rail's newsletter input
  // still behaves like an input.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (target && /^(INPUT|TEXTAREA|SELECT|BUTTON)$/.test(target.tagName)) return;
      if (target?.isContentEditable) return;

      if (e.key === "Enter") {
        e.preventDefault();
        submit();
      } else if (e.key === " ") {
        e.preventDefault();
        shuffle();
      }
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [submit, shuffle]);

  return (
    <>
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
          Placeholder game
        </div>
        <div
          style={{
            fontFamily: "var(--font-ui)",
            fontWeight: 400,
            fontSize: 12,
            color: "var(--color-faint)",
          }}
        >
          A real engine replaces this box
        </div>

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

      <div className="flex gap-2.5 px-4 lg:mt-7 lg:justify-center lg:gap-3 lg:px-0">
        <button
          type="button"
          onClick={shuffle}
          className="btn btn-outline flex-1 lg:flex-none lg:px-[26px]"
          style={{ height: 50 }}
        >
          Shuffle
        </button>
        <button
          type="button"
          onClick={submit}
          className="btn btn-primary flex-1 lg:flex-none lg:px-[34px]"
          style={{ height: 50 }}
        >
          Submit
        </button>
      </div>
    </>
  );
}
