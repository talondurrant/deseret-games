"use client";

import type { KeyboardEvent } from "react";
import { edgeLocation, geometry } from "./engine";

/**
 * The comb, drawn in SVG. Shared by the board and the admin editor; it knows
 * nothing about play state, only what to draw and which walls take clicks.
 *
 * Each interior wall owns the diamond between its two endpoints and the
 * centres of the two cells it separates. Those diamonds tile the grid, so
 * every point is a hit for exactly one wall and the hit areas are as large as
 * the grid allows, with no overlap at corners.
 */

/** Cell size in viewBox units. */
const S = 100;
/** Margin around the grid, so the border stroke isn't clipped. */
const P = 8;
const WALL = 8;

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

function hexagon(cx: number, cy: number, r: number) {
  return Array.from({ length: 6 }, (_, i) => {
    const a = (Math.PI / 3) * i - Math.PI / 2;
    return `${(cx + r * Math.cos(a)).toFixed(1)},${(cy + r * Math.sin(a)).toFixed(1)}`;
  }).join(" ");
}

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
        if (tone === "empty") return null;
        const r = Math.floor(cell / width);
        const c = cell % width;
        const animated = anim?.cells.has(cell);
        return (
          <g
            key={animated ? `${cell}:${anim!.id}` : cell}
            className={animated ? "hive-cell hive-in" : "hive-cell"}
            style={delay(anim?.cells, cell)}
          >
            <rect
              x={P + c * S}
              y={P + r * S}
              width={S}
              height={S}
              fill={tone === "honey" ? "var(--color-accent)" : "rgba(255, 210, 23, 0.35)"}
            />
            <polygon
              points={hexagon(P + (c + 0.5) * S, P + (r + 0.5) * S, S * 0.2)}
              fill="none"
              stroke="var(--color-ink)"
              strokeOpacity={tone === "honey" ? 0.28 : 0.14}
              strokeWidth={3}
            />
          </g>
        );
      })}

      {edges.map((e) => {
        const tone = wallTone(e);
        const s = segment(e);
        if (tone === "open" || tone === "trap") {
          return (
            <line
              key={e}
              x1={s.x1}
              y1={s.y1}
              x2={s.x2}
              y2={s.y2}
              stroke={tone === "trap" ? "#c99a00" : "var(--hair-28)"}
              strokeWidth={tone === "trap" ? 4 : 2}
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
            stroke={tone === "auto" ? "var(--color-disable)" : "var(--color-ink)"}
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
        fill="none"
        stroke="var(--color-ink)"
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
.hive-grid .hive-preview { stroke: var(--color-ink); stroke-opacity: 0; transition: stroke-opacity 120ms; }
@media (hover: hover) {
  .hive-grid .hive-hit:hover .hive-preview { stroke-opacity: 0.3; }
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
