"use client";

import type { KeyboardEvent } from "react";
import { Comb, RADIUS, S, Tile, WALL, GAP } from "../shared/art/parts";
import { FAINT, HONEY, HONEY_PALE, INK, STONE, TILE } from "../shared/art/palette";
import { edgeLocation, geometry } from "./engine";

/**
 * The comb, drawn in SVG. Shared by the board and the admin editor; it knows
 * nothing about play state, only what to draw and which walls take clicks.
 *
 * Cells are the shared tiles; walls are drawn in the gutters between them, so
 * an open wall is just the white gap and a closed one fills it with ink.
 *
 * Each interior wall owns the diamond between its two endpoints and the
 * centres of the two cells it separates. Those diamonds tile the grid, so
 * every point is a hit for exactly one wall and the hit areas are as large as
 * the grid allows, with no overlap at corners.
 */

/** Margin around the grid, so the frame's stroke isn't clipped. */
const P = WALL / 2 + 2;

export type WallTone = "closed" | "auto" | "open" | "trap";

export interface HiveGridProps {
  width: number;
  height: number;
  /** How to draw each wall, by edge id. */
  wallTone(e: number): WallTone;
  /** Cell fill, by cell index. */
  cellTone(cell: number): "empty" | "honey" | "pale";
  /** Whether a wall takes clicks and focus. */
  interactive(e: number): boolean;
  onWall(e: number): void;
  /** Accessible name for a wall. */
  wallLabel(e: number): string;
  /** Animation delay steps (×60ms) for walls and cells that just changed. */
  anim?: { id: number; edges: Map<number, number>; cells: Map<number, number> };
  label: string;
}

const STEP_MS = 60;


export default function HiveGrid({
  width,
  height,
  wallTone,
  cellTone,
  interactive,
  onWall,
  wallLabel,
  anim,
  label,
}: HiveGridProps) {
  const geo = geometry(width, height);
  const vw = width * S + 2 * P;
  const vh = height * S + 2 * P;

  const segment = (e: number) => {
    const at = edgeLocation(geo, e);
    if (at.kind === "h") {
      const y = P + (at.r + 1) * S;
      return {
        x1: P + at.c * S,
        y1: y,
        x2: P + (at.c + 1) * S,
        y2: y,
        diamond: `${P + at.c * S},${y} ${P + (at.c + 0.5) * S},${y - S / 2} ${P + (at.c + 1) * S},${y} ${P + (at.c + 0.5) * S},${y + S / 2}`,
      };
    }
    const x = P + (at.c + 1) * S;
    return {
      x1: x,
      y1: P + at.r * S,
      x2: x,
      y2: P + (at.r + 1) * S,
      diamond: `${x},${P + at.r * S} ${x + S / 2},${P + (at.r + 0.5) * S} ${x},${P + (at.r + 1) * S} ${x - S / 2},${P + (at.r + 0.5) * S}`,
    };
  };

  const delay = (map: Map<number, number> | undefined, key: number) => {
    const step = map?.get(key);
    return step === undefined ? undefined : { animationDelay: `${step * STEP_MS}ms` };
  };

  const onKey = (e: number) => (ev: KeyboardEvent) => {
    if (ev.key === "Enter" || ev.key === " ") {
      ev.preventDefault();
      onWall(e);
    }
  };

  const edges = Array.from({ length: geo.edgeCount }, (_, e) => e);
  const cells = Array.from({ length: geo.cellCount }, (_, i) => i);

  return (
    <svg
      viewBox={`0 0 ${vw} ${vh}`}
      preserveAspectRatio="xMidYMid meet"
      role="group"
      aria-label={label}
      className="hive-grid"
      style={{ width: "100%", height: "100%", display: "block", touchAction: "manipulation" }}
    >
      <style>{CSS}</style>

      {cells.map((cell) => {
        const tone = cellTone(cell);
        const x = P + (cell % width) * S;
        const y = P + Math.floor(cell / width) * S;
        if (tone === "empty") return <Tile key={cell} x={x} y={y} fill={TILE} />;
        const animated = anim?.cells.has(cell);
        return (
          <g
            key={animated ? `${cell}:${anim!.id}` : cell}
            className={animated ? "hive-cell hive-in" : "hive-cell"}
            style={delay(anim?.cells, cell)}
          >
            <Tile x={x} y={y} fill={tone === "honey" ? HONEY : HONEY_PALE} />
            <Comb x={x + S / 2} y={y + S / 2} />
          </g>
        );
      })}

      {edges.map((e) => {
        const tone = wallTone(e);
        const s = segment(e);
        // An open wall is the bare gutter. The editor marks traps in it.
        if (tone === "open") return null;
        if (tone === "trap") {
          return (
            <line
              key={e}
              x1={s.x1}
              y1={s.y1}
              x2={s.x2}
              y2={s.y2}
              stroke="#c99a00"
              strokeWidth={GAP / 2}
              strokeDasharray="7 7"
            />
          );
        }
        const animated = anim?.edges.has(e);
        return (
          <line
            key={animated ? `${e}:${anim!.id}` : e}
            className={animated ? "hive-wall hive-in" : "hive-wall"}
            style={delay(anim?.edges, e)}
            x1={s.x1}
            y1={s.y1}
            x2={s.x2}
            y2={s.y2}
            stroke={tone === "auto" ? STONE : INK}
            strokeWidth={WALL}
            strokeLinecap="square"
          />
        );
      })}

      <rect
        x={P}
        y={P}
        width={width * S}
        height={height * S}
        rx={RADIUS + GAP / 2}
        fill="none"
        stroke={INK}
        strokeWidth={WALL}
      />

      {edges.map((e) => {
        if (!interactive(e)) return null;
        const s = segment(e);
        return (
          <g
            key={e}
            className="hive-hit"
            role="button"
            tabIndex={0}
            aria-label={wallLabel(e)}
            onClick={() => onWall(e)}
            onKeyDown={onKey(e)}
          >
            <polygon points={s.diamond} fill="transparent" pointerEvents="all" />
            <line
              className="hive-preview"
              x1={s.x1}
              y1={s.y1}
              x2={s.x2}
              y2={s.y2}
              strokeWidth={WALL}
              strokeLinecap="square"
              pointerEvents="none"
            />
          </g>
        );
      })}
    </svg>
  );
}

const CSS = `
.hive-grid .hive-hit { cursor: pointer; outline: none; -webkit-tap-highlight-color: transparent; }
.hive-grid .hive-preview { stroke: ${INK}; stroke-opacity: 0; transition: stroke-opacity 120ms; }
@media (hover: hover) {
  .hive-grid .hive-hit:hover .hive-preview { stroke: ${FAINT}; stroke-opacity: 1; }
}
.hive-grid .hive-hit:focus-visible .hive-preview { stroke: var(--color-accent); stroke-opacity: 1; }
.hive-grid .hive-in { transform-box: fill-box; transform-origin: center; }
.hive-grid line.hive-in { animation: hive-wall-in 160ms ease-out backwards; }
.hive-grid g.hive-in { animation: hive-cell-in 220ms ease-out backwards; }
@keyframes hive-wall-in { from { opacity: 0; transform: scale(0.15); } }
@keyframes hive-cell-in { from { opacity: 0; transform: scale(0.55); } }
@media (prefers-reduced-motion: reduce) {
  .hive-grid .hive-in { animation: none !important; }
  .hive-grid .hive-preview { transition: none; }
}
`;
