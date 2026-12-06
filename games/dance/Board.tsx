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

// The dance: each flash shows for FLASH_MS with a short dark gap between.
const LEAD_MS = 380;
const FLASH_MS = 1000;
const FLASH_GAP_MS = 240;
// A flight: per move the flash comes up, the bee moves into its square while
// it's showing (or bumps), then the flash goes dark before the next move.
const FLY_MOVE_AT_MS = 180;
const FLY_FLASH_MS = 520;
const FLY_GAP_MS = 90;
const STEP_MS = 160;
const STOP_MARK_MS = 1600;

type Anim =
  /** `step` is the flash showing, null between flashes. */
  | { kind: "dance"; step: number | null }
  /** `flash` is showing (null between moves); `bump` marks a dark square hit. */
  | { kind: "fly"; flash: number | null; bee: number; bump: number | null; move: number };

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
  const planKey = `${board.bee}:${board.moves}`;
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
    const commit = () => {
      setAnim(null);
      if (outcome.bumped !== null) {
        const move = board.moves + outcome.spent;
        setStopMark({ cell: outcome.bumped, move });
        later(STOP_MARK_MS, () => setStopMark((m) => (m?.move === move ? null : m)));
      }
      // Commit last: a winning flight ends the game and the chrome swaps in the
      // results card, so the bee has to land first.
      play({ kind: "fly", path });
    };
    // One move per flash: flash i comes up, then the bee moves into walked[i]
    // (or bumps on the dark square) while it's showing.
    let bee = board.bee;
    outcome.flashes.forEach((flash, i) => {
      const move = board.moves + i + 1;
      const t = i * (FLY_FLASH_MS + FLY_GAP_MS);
      const from = bee;
      const to = i < outcome.walked.length ? outcome.walked[i] : from;
      const bump = i < outcome.walked.length ? null : outcome.bumped;
      later(t, () => setAnim({ kind: "fly", flash, bee: from, bump: null, move }));
      later(t + FLY_MOVE_AT_MS, () => setAnim({ kind: "fly", flash, bee: to, bump, move }));
      later(t + FLY_FLASH_MS, () => setAnim({ kind: "fly", flash: null, bee: to, bump, move }));
      bee = to;
    });
    later(outcome.flashes.length * (FLY_FLASH_MS + FLY_GAP_MS), commit);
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

  const showing =
    anim?.kind === "dance" ? anim.step : anim?.kind === "fly" ? anim.flash : null;
  const shown = new Set<number>(showing !== null ? puzzle.flashes[showing] : []);
  const beeCell = anim?.kind === "fly" ? anim.bee : board.bee;
  const bee = centreXY(beeCell, size);
  const nextMove = board.moves + 1;
  const nextFlash = flashFor(board.moves, K) + 1;
  const bumpCell = anim?.kind === "fly" ? anim.bump : (stopMark?.cell ?? null);

  const last = board.log[board.log.length - 1];
  const trail = last ? [last.from, ...last.walked] : [];

  let headline: string;
  let hint: string;
  if (anim?.kind === "dance") {
    headline = anim.step !== null ? `Flash ${anim.step + 1} of ${K}` : "Watch closely";
    hint =
      anim.step !== null
        ? `Move ${anim.step + 1}: the bee can only move into an open square`
        : "Next flash…";
  } else if (!board.watched) {
    headline = "The dance";
    hint = `${plural(K, "flash")}, one per move. Watch which squares stay open, then fly the bee to the hive.`;
  } else if (over) {
    headline = "Home to the hive";
    hint = `${plural(board.moves, "move")} · par ${puzzle.par}`;
  } else if (anim?.kind === "fly") {
    headline = `Move ${anim.move}`;
    hint = anim.bump !== null ? "Bumped — that square was dark." : `Flash ${flashFor(anim.move - 1, K) + 1}`;
  } else {
    headline = `Move ${nextMove}`;
    if (stopMark) hint = `Bumped — that square was dark on move ${stopMark.move}. You stay put.`;
    else if (reachedHive) hint = "That path reaches the hive. Fly!";
    else if (path.length) hint = `${plural(path.length, "move")} planned, one square per flash`;
    else hint = "Tap squares to plan your route: your move 1 lands during flash 1, and so on.";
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
      sub={board.watched && !over && !anim ? `Next move is flash ${nextFlash} of ${K}` : undefined}
      stats={[
        ["Moves", board.moves],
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
          const stopped = bumpCell === cell;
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
        {bumpCell !== null && <Cross {...centreXY(bumpCell, size)} />}

        {/* The last flight, faintly. */}
        {trail.length > 1 && !anim && (
          <Trail points={trail.map((c) => centreXY(c, size))} dashed />
        )}

        {/* The planned path. */}
        {path.length > 0 && anim?.kind !== "fly" && (
          <g pointerEvents="none">
            <Trail points={[board.bee, ...path].map((c) => centreXY(c, size))} width={7} />
            {/* Each step is labelled with the flash it lands in. */}
            {path.map((cell, i) => {
              const p = centreXY(cell, size);
              const isTip = i === path.length - 1;
              return (
                <g key={cell}>
                  <circle
                    cx={p.x}
                    cy={p.y}
                    r={17}
                    fill={isTip ? PAPER : INK}
                    stroke={INK}
                    strokeWidth={isTip ? 5 : 0}
                  />
                  <text
                    x={p.x}
                    y={p.y}
                    textAnchor="middle"
                    dominantBaseline="central"
                    fontFamily="var(--font-ui)"
                    fontWeight={700}
                    fontSize={18}
                    fill={isTip ? INK : PAPER}
                  >
                    {flashFor(board.moves + i, K) + 1}
                  </text>
                </g>
              );
            })}
          </g>
        )}

        <g
          pointerEvents="none"
          style={{
            transform: `translate(${bee.x}px, ${bee.y}px)`,
            transition: reduced
              ? undefined
              : `transform ${STEP_MS}ms ease-out`,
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
