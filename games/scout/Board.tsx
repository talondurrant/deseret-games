"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { usePlay, type PlayStatus } from "@/lib/games/playStore";
import type { BoardProps } from "../types";
import {
  checkFlowers,
  dragTrail,
  stepTrail,
  type ScoutBoard,
  type ScoutMove,
  type ScoutPuzzle,
  type Trail,
} from "./engine";
import Meadow from "./Meadow";

/**
 * The reader's meadow. A drag or tap edits a local draft of the trail; the
 * finished gesture is committed as one `set` move on pointer up, so saves stay
 * small and resume exactly where the reader left off.
 */
export default function ScoutBoardView({ config, puzzle: rawPuzzle }: BoardProps) {
  const puzzle = rawPuzzle as ScoutPuzzle;
  const board = usePlay<ScoutBoard, ScoutMove, ScoutBoard>((s) => s.board);
  const status = usePlay<ScoutBoard, ScoutMove, PlayStatus>((s) => s.status);
  const play = usePlay<ScoutBoard, ScoutMove, (m: ScoutMove) => void>((s) => s.play);

  const [draft, setDraftState] = useState<Trail | null>(null);
  const draftRef = useRef<Trail | null>(null);
  const setDraft = (next: Trail | null) => {
    draftRef.current = next;
    setDraftState(next);
  };

  const won = status === "won";
  const trail: Trail = draft ?? board;

  const commit = useCallback(
    (next: Trail) => {
      if (next.closed === board.closed && sameCells(next.path, board.path)) return;
      play({ kind: "set", path: next.path, closed: next.closed });
    },
    [board, play],
  );

  const onCellDown = (cell: number) => {
    if (won) return;
    setDraft(stepTrail(puzzle, board, cell, "tap") ?? board);
  };
  const onCellEnter = (cell: number) => {
    const current = draftRef.current;
    if (won || !current) return;
    const next = dragTrail(puzzle, current, cell);
    if (next) setDraft(next);
  };
  const onRelease = () => {
    const current = draftRef.current;
    setDraft(null);
    if (current && !won) commit(current);
  };

  // Arrow keys walk the trail's end; Backspace steps back. Guarded so inputs
  // elsewhere on the page still behave like inputs.
  useEffect(() => {
    if (won) return;
    const onKey = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (target && /^(INPUT|TEXTAREA|SELECT|BUTTON)$/.test(target.tagName)) return;
      if (target?.isContentEditable || e.metaKey || e.ctrlKey || e.altKey) return;
      const { width, height } = puzzle;
      const end = board.path[board.path.length - 1] ?? puzzle.hive;
      const r = Math.floor(end / width);
      const c = end % width;
      let next: Trail | null = null;
      const dir: Record<string, [number, number]> = {
        ArrowUp: [-1, 0],
        ArrowDown: [1, 0],
        ArrowLeft: [0, -1],
        ArrowRight: [0, 1],
      };
      if (e.key in dir) {
        e.preventDefault();
        if (board.path.length === 0) {
          next = { path: [puzzle.hive], closed: false };
        } else {
          const [dr, dc] = dir[e.key];
          if (r + dr < 0 || r + dr >= height || c + dc < 0 || c + dc >= width) return;
          // On a closed loop, stepping back along the trail reopens it.
          const base = board.closed ? { path: board.path, closed: false } : board;
          next = dragTrail(puzzle, base, (r + dr) * width + c + dc);
        }
      } else if (e.key === "Backspace" && board.path.length > 0) {
        e.preventDefault();
        next = board.closed ? { path: board.path, closed: false } : { path: board.path.slice(0, -1), closed: false };
      }
      if (next) commit(next);
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [board, commit, puzzle, won]);

  const checks = checkFlowers(puzzle, trail.path);
  const satisfied = checks.filter((f) => f.touches === f.petals).length;
  const total = checks.length;
  const flowers = `${satisfied} of ${total} ${total === 1 ? "flower" : "flowers"}`;
  const statusLine = won
    ? "Trail complete. The hive can follow you home."
    : trail.path.length === 0
      ? `Start at the hive · ${flowers}`
      : trail.closed
        ? `Loop closed — check the flowers · ${flowers}`
        : `Loop open · ${flowers}`;

  return (
    <>
      <div
        className="canvas-box"
        style={{ ["--canvas-h" as string]: `${config.canvas.h}px` }}
      >
        <div className="absolute inset-2 lg:inset-4">
          <Meadow
            layout={puzzle}
            path={trail.path}
            closed={trail.closed}
            celebrate={won}
            disabled={won}
            label={`Meadow, ${puzzle.width} by ${puzzle.height}. ${statusLine}`}
            onCellDown={onCellDown}
            onCellEnter={onCellEnter}
            onRelease={onRelease}
          />
        </div>
      </div>

      <div className="flex flex-col items-center gap-3 px-4 lg:mt-6 lg:px-0">
        <p
          role="status"
          aria-live="polite"
          style={{
            fontFamily: "var(--font-ui)",
            fontWeight: 600,
            fontSize: 13,
            color: won ? "var(--color-true)" : "var(--color-ink-2)",
            textAlign: "center",
          }}
        >
          {statusLine}
        </p>
        <button
          type="button"
          onClick={() => commit({ path: [], closed: false })}
          disabled={won || board.path.length === 0}
          className="btn btn-outline w-full lg:w-auto lg:px-[26px]"
          style={{ height: 50 }}
        >
          Clear trail
        </button>
      </div>
    </>
  );
}

function sameCells(a: readonly number[], b: readonly number[]) {
  return a.length === b.length && a.every((v, i) => v === b[i]);
}
