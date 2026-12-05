"use client";

import { useCallback, useState } from "react";
import { usePlay } from "@/lib/games/playStore";
import type { PlayStatus } from "@/lib/games/playStore";
import type { BoardProps } from "../types";
import HiveGrid from "./HiveGrid";
import {
  cascadeFor,
  edgeLocation,
  geometry,
  isFilled,
  parOf,
  type HiveBoard,
  type HiveMove,
  type HivePuzzle,
} from "./engine";

type Anim = { id: number; edges: Map<number, number>; cells: Map<number, number> };

/**
 * The Hive board: the comb plus its readout. A click closes one open wall; the
 * cascade it sets off is replayed as a quick staggered sequence.
 */
export default function HiveBoardView({ config, puzzle: rawPuzzle }: BoardProps) {
  const puzzle = rawPuzzle as HivePuzzle;
  const board = usePlay<HiveBoard, HiveMove, HiveBoard>((s) => s.board);
  const status = usePlay<HiveBoard, HiveMove, PlayStatus>((s) => s.status);
  const play = usePlay<HiveBoard, HiveMove, (m: HiveMove) => void>((s) => s.play);
  const reset = usePlay<HiveBoard, HiveMove, () => void>((s) => s.reset);
  const [anim, setAnim] = useState<Anim | null>(null);

  const geo = geometry(puzzle.width, puzzle.height);
  const done = status === "won" || status === "lost";

  const click = useCallback(
    (e: number) => {
      // Closed walls aren't moves: never send them to the store.
      if (done || board.closed[e]) return;
      const steps = cascadeFor(geo, board.closed, e);
      const edges = new Map<number, number>();
      const cells = new Map<number, number>();
      steps.forEach((step, i) => {
        for (const edge of step.edges) edges.set(edge, i);
        for (const cell of step.cells) cells.set(cell, i);
      });
      setAnim((prev) => ({ id: (prev?.id ?? 0) + 1, edges, cells }));
      play({ e });
    },
    [board.closed, done, geo, play],
  );

  const cellName = (cell: number) =>
    `row ${Math.floor(cell / puzzle.width) + 1}, column ${(cell % puzzle.width) + 1}`;
  const wallLabel = (e: number) => {
    const at = edgeLocation(geo, e);
    const [a] = geo.ends[e];
    return `Close the wall ${at.kind === "h" ? "below" : "right of"} ${cellName(a)}`;
  };

  let filled = 0;
  for (let cell = 0; cell < geo.cellCount; cell++) if (isFilled(geo, board.closed, cell)) filled++;
  // Clicks spent on walls that sit on no loop: what's already been lost to par.
  const wasted = Math.max(0, board.clicks + parOf(geo, board.closed) - puzzle.par);

  return (
    <>
      <div
        className="canvas-box"
        style={{ ["--canvas-h" as string]: `${config.canvas.h}px` }}
      >
        <div style={{ position: "absolute", inset: 12 }}>
          <HiveGrid
            width={puzzle.width}
            height={puzzle.height}
            label={`Hive, ${puzzle.width} by ${puzzle.height}. ${filled} of ${geo.cellCount} cells filled.`}
            wallTone={(e) => (board.closed[e] ? "closed" : "open")}
            cellTone={(cell) => (isFilled(geo, board.closed, cell) ? "honey" : "empty")}
            interactive={(e) => !done && !board.closed[e]}
            onWall={click}
            wallLabel={wallLabel}
            anim={anim ?? undefined}
          />
        </div>
      </div>

      <div className="flex items-center gap-2.5 px-4 lg:mt-7 lg:justify-center lg:gap-3 lg:px-0">
        <div
          className="flex-1 lg:flex-none lg:px-4"
          aria-live="polite"
          style={{
            fontFamily: "var(--font-ui)",
            fontSize: 15,
            fontWeight: 600,
            color: "var(--color-ink)",
            fontVariantNumeric: "tabular-nums",
          }}
        >
          Moves {board.clicks} · Par {puzzle.par}
          {wasted > 0 && (
            <span style={{ fontWeight: 400, color: "var(--color-mute)" }}> · {wasted} over</span>
          )}
        </div>
        <button
          type="button"
          onClick={() => {
            setAnim(null);
            reset();
          }}
          disabled={board.clicks === 0 || done}
          className="btn btn-outline lg:px-[26px]"
          style={{ height: 50, padding: "0 22px" }}
        >
          Start over
        </button>
      </div>
    </>
  );
}
