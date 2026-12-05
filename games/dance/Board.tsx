"use client";

import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { usePlay } from "@/lib/games/playStore";
import type { BoardProps } from "../types";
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

/** SVG units per cell, and the gutter inside each one. */
const S = 100;
const GAP = 8;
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

  const points = (cells: number[]) =>
    cells
      .map((c) => {
        const p = centreXY(c, size);
        return `${p.x},${p.y}`;
      })
      .join(" ");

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
  const meta = {
    fontFamily: "var(--font-ui)",
    fontWeight: 600,
    fontSize: 11,
    letterSpacing: "0.08em",
    textTransform: "uppercase" as const,
    color: "var(--color-ink-2)",
  };

  return (
    <>
      <div
        className="canvas-box flex flex-col"
        style={{ ["--canvas-h" as string]: `${config.canvas.h}px`, padding: 12 }}
      >
        <div className="flex items-end justify-between gap-3 pb-2">
          <div aria-live="polite">
            <div
              style={{
                fontFamily: "var(--font-display)",
                fontSize: anim?.kind === "dance" ? 24 : 20,
                lineHeight: 1.1,
                color: "var(--color-true)",
              }}
            >
              {headline}
            </div>
            {board.watched && !over && anim?.kind !== "dance" && (
              <div style={{ ...meta, fontWeight: 400, letterSpacing: "0.02em", textTransform: "none", fontSize: 12 }}>
                Uses flash {nextFlash} of {K}
              </div>
            )}
          </div>
          <div className="shrink-0 text-right" style={meta}>
            Moves {board.flights}
            <span style={{ color: "var(--color-accent)", padding: "0 5px" }}>•</span>
            Replays {board.replays}
            <span style={{ color: "var(--color-accent)", padding: "0 5px" }}>•</span>
            Par {puzzle.par}
          </div>
        </div>

        <div className="relative min-h-0 flex-1">
          <svg
            viewBox={`0 0 ${size * S} ${size * S}`}
            preserveAspectRatio="xMidYMid meet"
            className="absolute inset-0 h-full w-full"
            role="img"
            aria-label={`${size} by ${size} grid. Bee at row ${rowOf(board.bee, size) + 1}, column ${
              colOf(board.bee, size) + 1
            }. Hive at the centre.`}
            style={{ touchAction: "manipulation", userSelect: "none" }}
          >
            {Array.from({ length: size * size }, (_, cell) => {
              const x = colOf(cell, size) * S + GAP / 2;
              const y = rowOf(cell, size) * S + GAP / 2;
              const isCentre = cell === centre;
              const blocked = shown.has(cell);
              const stopped = stopMark?.cell === cell;
              const can = extendable.has(cell);
              const fill = blocked || stopped
                ? "var(--color-ink)"
                : isCentre
                  ? "var(--color-accent)"
                  : can
                    ? "rgba(255, 210, 23, 0.38)"
                    : "var(--color-tint)";
              return (
                <rect
                  key={cell}
                  x={x}
                  y={y}
                  width={S - GAP}
                  height={S - GAP}
                  rx={12}
                  onClick={() => clickCell(cell)}
                  style={{
                    fill,
                    transition,
                    cursor: can || path.includes(cell) ? "pointer" : "default",
                  }}
                />
              );
            })}

            {/* The hive: a hexagon in the centre cell. */}
            <Hive {...centreXY(centre, size)} />

            {/* Where the bee stopped: a yellow cross on the closed square. */}
            {stopMark && <Cross {...centreXY(stopMark.cell, size)} />}

            {/* The last flight, faintly. */}
            {trail.length > 1 && anim?.kind !== "dance" && (
              <polyline
                points={points(trail)}
                fill="none"
                style={{ stroke: "var(--color-mute)" }}
                strokeWidth={4}
                strokeDasharray="2 12"
                strokeLinecap="round"
                strokeLinejoin="round"
                pointerEvents="none"
              />
            )}

            {/* The planned path. */}
            {path.length > 0 && anim?.kind !== "fly" && (
              <g pointerEvents="none">
                <polyline
                  points={points([board.bee, ...path])}
                  fill="none"
                  style={{ stroke: "var(--color-ink)" }}
                  strokeWidth={7}
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
                {path.map((cell, i) => {
                  const p = centreXY(cell, size);
                  const isTip = i === path.length - 1;
                  return (
                    <circle
                      key={cell}
                      cx={p.x}
                      cy={p.y}
                      r={isTip ? 15 : 9}
                      style={{
                        fill: isTip ? "var(--color-paper)" : "var(--color-ink)",
                        stroke: "var(--color-ink)",
                      }}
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
              <Bee />
            </g>
          </svg>
        </div>

        <div
          className="pt-2 text-center"
          style={{ fontFamily: "var(--font-ui)", fontSize: 13, color: "var(--color-ink-2)", minHeight: 26 }}
        >
          {hint}
        </div>
      </div>

      <div className="flex gap-2.5 px-4 lg:mt-7 lg:justify-center lg:gap-3 lg:px-0">
        {!board.watched ? (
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
        )}
      </div>
    </>
  );
}

/** A small hexagon outline: the hive. */
function Hive({ x, y }: { x: number; y: number }) {
  const r = 24;
  const pts = Array.from({ length: 6 }, (_, i) => {
    const a = (Math.PI / 3) * i + Math.PI / 6;
    return `${x + r * Math.cos(a)},${y + r * Math.sin(a)}`;
  }).join(" ");
  return (
    <polygon
      points={pts}
      fill="none"
      style={{ stroke: "var(--color-ink)" }}
      strokeWidth={5}
      strokeLinejoin="round"
      pointerEvents="none"
    />
  );
}

function Cross({ x, y }: { x: number; y: number }) {
  const d = 16;
  return (
    <path
      d={`M${x - d},${y - d}L${x + d},${y + d}M${x + d},${y - d}L${x - d},${y + d}`}
      style={{ stroke: "var(--color-accent)" }}
      strokeWidth={8}
      strokeLinecap="round"
      pointerEvents="none"
    />
  );
}

/** The bee, drawn about the origin: wings, striped body, head. */
function Bee() {
  return (
    <g>
      <ellipse cx={-10} cy={-17} rx={13} ry={9} transform="rotate(-25 -10 -17)" fill="#ffffff" stroke="#1e1e1e" strokeWidth={3} opacity={0.95} />
      <ellipse cx={9} cy={-17} rx={13} ry={9} transform="rotate(25 9 -17)" fill="#ffffff" stroke="#1e1e1e" strokeWidth={3} opacity={0.95} />
      <ellipse cx={0} cy={4} rx={24} ry={18} fill="#ffd217" stroke="#1e1e1e" strokeWidth={4} />
      <path d="M-7,-12 L-7,20 M7,-12 L7,20" stroke="#1e1e1e" strokeWidth={6} strokeLinecap="round" />
      <circle cx={26} cy={4} r={9} fill="#1e1e1e" />
      <path d="M-24,4 L-33,4" stroke="#1e1e1e" strokeWidth={4} strokeLinecap="round" />
    </g>
  );
}
