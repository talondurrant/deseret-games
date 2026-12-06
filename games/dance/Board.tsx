"use client";

import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { usePlay } from "@/lib/games/playStore";
import type { BoardProps } from "../types";
import BoardFrame from "../shared/BoardFrame";
import { Bee, Hive, S, Tile, Trail } from "../shared/art/parts";
import { HONEY, HONEY_PALE, INK, PAPER, TILE } from "../shared/art/palette";
import {
  centreOf,
  colOf,
  flashFor,
  neighbours,
  rowOf,
  simulateFlight,
  type DanceBoard,
  type DanceMove,
  type DancePuzzle,
} from "./engine";

const FLASH_MS = 1100;
const FLASH_GAP_MS = 260;
const LEAD_MS = 380;
const STEP_MS = 120;
const STOP_MARK_MS = 1300;

type Anim = { kind: "dance"; step: number | null } | { kind: "fly"; cells: number[]; at: number };

const motionQuery = "(prefers-reduced-motion: reduce)";
function subscribeMotion(cb: () => void) {
  const mq = window.matchMedia(motionQuery);
  mq.addEventListener("change", cb);
  return () => mq.removeEventListener("change", cb);
}
function useReducedMotion() {
  return useSyncExternalStore(
    subscribeMotion,
    () => window.matchMedia(motionQuery).matches,
    () => false,
  );
}

const centreXY = (cell: number, size: number) => ({
  x: colOf(cell, size) * S + S / 2,
  y: rowOf(cell, size) * S + S / 2,
});

const plural = (n: number, word: string) => `${n} ${word}${n === 1 ? "" : "s"}`;

export default function DanceBoardView({ config, puzzle: rawPuzzle }: BoardProps) {
  const puzzle = rawPuzzle as DancePuzzle;
  const board = usePlay<DanceBoard, DanceMove, DanceBoard>((s) => s.board);
  const status = usePlay<DanceBoard, DanceMove, string>((s) => s.status);
  const play = usePlay<DanceBoard, DanceMove, (m: DanceMove) => void>((s) => s.play);
  const reduced = useReducedMotion();

  const { size } = puzzle;
  const K = puzzle.flashes.length;
  const centre = centreOf(size);

  // The plan belongs to one bee position and move number; when the board moves
  // on (a flight, or a reset from the chrome) a stale plan simply reads empty.
  const planKey = `${board.bee}:${board.flights}`;
  const [plan, setPlan] = useState<{ key: string; cells: number[] }>({ key: "", cells: [] });
  const path = plan.key === planKey ? plan.cells : [];
  const [anim, setAnim] = useState<Anim | null>(null);
  const [stopMark, setStopMark] = useState<{ cell: number; move: number } | null>(null);

  const timers = useRef<number[]>([]);
  const later = (ms: number, fn: () => void) => {
    timers.current.push(window.setTimeout(fn, ms));
  };
  useEffect(() => {
    const list = timers.current;
    return () => list.forEach((id) => window.clearTimeout(id));
  }, []);

  const over = status === "won" || status === "lost";
  const locked = anim !== null || over;
  const canPlan = board.watched && !locked;
  const tip = path.length ? path[path.length - 1] : board.bee;
  const reachedHive = path.includes(centre);

  const extendable = new Set<number>(
    canPlan && !reachedHive
      ? neighbours(tip, size).filter((n) => n !== board.bee && !path.includes(n))
      : [],
  );

  const setPath = (cells: number[]) => setPlan({ key: planKey, cells });

  const clickCell = (cell: number) => {
    if (!canPlan) return;
    if (cell === board.bee) return setPath([]);
    const at = path.indexOf(cell);
    if (at === path.length - 1 && at >= 0) return setPath(path.slice(0, -1));
    if (at >= 0) return setPath(path.slice(0, at + 1));
    if (extendable.has(cell)) setPath([...path, cell]);
  };

  // --- The dance ------------------------------------------------------------

  const runDance = () => {
    setAnim({ kind: "dance", step: null });
    for (let i = 0; i < K; i++) {
      const on = LEAD_MS + i * (FLASH_MS + FLASH_GAP_MS);
      later(on, () => setAnim({ kind: "dance", step: i }));
      later(on + FLASH_MS, () => setAnim({ kind: "dance", step: null }));
    }
    later(LEAD_MS + K * (FLASH_MS + FLASH_GAP_MS), () => setAnim(null));
  };

  const watch = () => {
    if (locked) return;
    play({ kind: board.watched ? "replay" : "watch" });
    runDance();
  };

  // --- Flying ---------------------------------------------------------------

  const fly = () => {
    if (!canPlan || path.length === 0) return;
    const outcome = simulateFlight(puzzle, board, path);
    if (!outcome.valid) return;
    const move = board.flights + 1;
    const commit = () => {
      setAnim(null);
      if (outcome.blocked) {
        setStopMark({ cell: outcome.end, move });
        later(STOP_MARK_MS, () => setStopMark((m) => (m?.move === move ? null : m)));
      }
      // Commit last: a winning flight ends the game and the chrome swaps in the
      // results card, so the bee has to land first.
      play({ kind: "fly", path });
    };
    if (reduced) return commit();
    setAnim({ kind: "fly", cells: outcome.walked, at: -1 });
    outcome.walked.forEach((_, i) =>
      later((i + 1) * STEP_MS, () => setAnim({ kind: "fly", cells: outcome.walked, at: i })),
    );
    later(outcome.walked.length * STEP_MS + 140, commit);
  };

  // --- Keyboard -------------------------------------------------------------
  // Arrows extend the path (or step back), Return flies, Backspace undoes,
  // Escape clears. Guarded so inputs elsewhere still behave like inputs.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (target && /^(INPUT|TEXTAREA|SELECT|BUTTON)$/.test(target.tagName)) return;
      if (target?.isContentEditable) return;
      if (!canPlan) return;

      const delta: Record<string, [number, number]> = {
        ArrowUp: [-1, 0],
        ArrowDown: [1, 0],
        ArrowLeft: [0, -1],
        ArrowRight: [0, 1],
      };
      if (e.key in delta) {
        e.preventDefault();
        const [dr, dc] = delta[e.key];
        const r = rowOf(tip, size) + dr;
        const c = colOf(tip, size) + dc;
        if (r < 0 || r >= size || c < 0 || c >= size) return;
        const cell = r * size + c;
        const prev = path.length > 1 ? path[path.length - 2] : board.bee;
        if (path.length && cell === prev) setPath(path.slice(0, -1));
        else if (extendable.has(cell)) setPath([...path, cell]);
      } else if (e.key === "Enter") {
        e.preventDefault();
        fly();
      } else if (e.key === "Backspace") {
        e.preventDefault();
        setPath(path.slice(0, -1));
      } else if (e.key === "Escape") {
        setPath([]);
      }
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  });

  // --- Derived view ---------------------------------------------------------

  const danceStep = anim?.kind === "dance" ? anim.step : null;
  const shown = new Set<number>(danceStep !== null ? puzzle.flashes[danceStep] : []);
  const beeCell = anim?.kind === "fly" && anim.at >= 0 ? anim.cells[anim.at] : board.bee;
  const bee = centreXY(beeCell, size);
  const nextMove = board.flights + 1;
  const nextFlash = flashFor(board.flights, K) + 1;

  const last = board.log[board.log.length - 1];
  const lastFrom = board.log.length > 1 ? board.log[board.log.length - 2].stoppedAt : puzzle.start;
  const trail = last
    ? [lastFrom, ...last.path.slice(0, last.path.indexOf(last.stoppedAt) + 1)]
    : [];

  let headline: string;
  let hint: string;
  if (anim?.kind === "dance") {
    headline = danceStep !== null ? `Move ${danceStep + 1} of ${K}` : "Watch closely";
    hint = danceStep !== null ? "Remember the black squares" : K > 1 ? "Next flash…" : "Ready…";
  } else if (!board.watched) {
    headline = "The dance";
    hint = `${plural(K, "flash")} show the way in. Watch, then fly the bee to the hive.`;
  } else if (over) {
    headline = "Home to the hive";
    hint = `${plural(board.flights, "move")} · par ${puzzle.par}`;
  } else {
    headline = `Move ${nextMove}`;
    if (stopMark) hint = `Stopped — that square was closed on move ${stopMark.move}.`;
    else if (anim?.kind === "fly") hint = "Flying…";
    else if (reachedHive) hint = "That path reaches the hive. Fly!";
    else if (path.length) hint = `${plural(path.length, "square")} planned`;
    else hint = "Tap a square next to the bee to start a path.";
  }

  const transition = reduced ? undefined : "fill 140ms ease";

  const controls = !board.watched ? (
    <button
      type="button"
      onClick={watch}
      disabled={locked}
      className="btn btn-primary flex-1 lg:flex-none lg:px-[34px]"
      style={{ height: 50 }}
    >
      Watch the dance
    </button>
  ) : (
    <>
      <button
        type="button"
        onClick={watch}
        disabled={locked}
        className="btn btn-outline flex-1 lg:flex-none lg:px-[20px]"
        style={{ height: 50 }}
        title="Each replay adds one to your score"
      >
        Replay dance <span style={{ fontWeight: 400, marginLeft: 6, opacity: 0.7 }}>+1</span>
      </button>
      <button
        type="button"
        onClick={() => setPath([])}
        disabled={locked || path.length === 0}
        className="btn btn-outline flex-1 lg:flex-none lg:px-[20px]"
        style={{ height: 50 }}
      >
        Clear
      </button>
      <button
        type="button"
        onClick={fly}
        disabled={locked || path.length === 0}
        className="btn btn-primary flex-1 lg:flex-none lg:px-[34px]"
        style={{ height: 50 }}
      >
        Fly
      </button>
    </>
  );

  return (
    <BoardFrame
      config={config}
      headline={headline}
      sub={board.watched && !over && anim?.kind !== "dance" ? `Uses flash ${nextFlash} of ${K}` : undefined}
      stats={[
        ["Moves", board.flights],
        ["Replays", board.replays],
        ["Par", puzzle.par],
      ]}
      hint={hint}
      controls={controls}
    >
      <svg
        viewBox={`0 0 ${size * S} ${size * S}`}
        preserveAspectRatio="xMidYMid meet"
        className="h-full w-full"
        role="img"
        aria-label={`${size} by ${size} grid. Bee at row ${rowOf(board.bee, size) + 1}, column ${
          colOf(board.bee, size) + 1
        }. Hive at the centre.`}
        style={{ touchAction: "manipulation", userSelect: "none", display: "block" }}
      >
        {Array.from({ length: size * size }, (_, cell) => {
          const isCentre = cell === centre;
          const blocked = shown.has(cell);
          const stopped = stopMark?.cell === cell;
          const can = extendable.has(cell);
          const fill = blocked || stopped ? INK : isCentre ? HONEY : can ? HONEY_PALE : TILE;
          return (
            <Tile
              key={cell}
              x={colOf(cell, size) * S}
              y={rowOf(cell, size) * S}
              fill={fill}
              onClick={() => clickCell(cell)}
              style={{ transition, cursor: can || path.includes(cell) ? "pointer" : "default" }}
            />
          );
        })}

        <g pointerEvents="none">
          <Hive {...centreXY(centre, size)} home={over} />
        </g>

        {/* Where the bee stopped: a yellow cross on the closed square. */}
        {stopMark && <Cross {...centreXY(stopMark.cell, size)} />}

        {/* The last flight, faintly. */}
        {trail.length > 1 && anim?.kind !== "dance" && (
          <Trail points={trail.map((c) => centreXY(c, size))} dashed />
        )}

        {/* The planned path. */}
        {path.length > 0 && anim?.kind !== "fly" && (
          <g pointerEvents="none">
            <Trail points={[board.bee, ...path].map((c) => centreXY(c, size))} width={7} />
            {path.map((cell, i) => {
              const p = centreXY(cell, size);
              const isTip = i === path.length - 1;
              return (
                <circle
                  key={cell}
                  cx={p.x}
                  cy={p.y}
                  r={isTip ? 14 : 8}
                  fill={isTip ? PAPER : INK}
                  stroke={INK}
                  strokeWidth={isTip ? 6 : 0}
                />
              );
            })}
          </g>
        )}

        <g
          pointerEvents="none"
          style={{
            transform: `translate(${bee.x}px, ${bee.y}px)`,
            transition: reduced ? undefined : `transform ${STEP_MS}ms linear`,
          }}
        >
          <Bee scale={0.95} />
        </g>
      </svg>
    </BoardFrame>
  );
}

function Cross({ x, y }: { x: number; y: number }) {
  const d = 16;
  return (
    <path
      d={`M${x - d},${y - d}L${x + d},${y + d}M${x + d},${y - d}L${x - d},${y + d}`}
      stroke={HONEY}
      strokeWidth={9}
      strokeLinecap="round"
      pointerEvents="none"
    />
  );
}
