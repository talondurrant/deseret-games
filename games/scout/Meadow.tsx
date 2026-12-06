"use client";

import { useRef, type PointerEvent as ReactPointerEvent } from "react";
import { Flower, Hive, S, Stone, Tile, Trail } from "../shared/art/parts";
import { HONEY, INK, TILE } from "../shared/art/palette";
import { isFlowerCode, touchesOf, type ScoutLayout } from "./engine";

/**
 * The meadow drawing, shared by the reader's board and the admin editor: the
 * grid, the hive, flowers with their petals, obstacles, and the trail. It
 * turns pointer input into cell events and leaves the trail logic to its
 * parent, which is what differs between playing and authoring.
 */

const PAD = 4;

export interface MeadowProps {
  layout: ScoutLayout;
  path: readonly number[];
  closed: boolean;
  /** Pulse the trail once (respects reduced motion). */
  celebrate?: boolean;
  /** Ignore input, e.g. once the puzzle is solved. */
  disabled?: boolean;
  label: string;
  onCellDown?(cell: number): void;
  onCellEnter?(cell: number): void;
  onRelease?(): void;
}

export default function Meadow({
  layout,
  path,
  closed,
  celebrate,
  disabled,
  label,
  onCellDown,
  onCellEnter,
  onRelease,
}: MeadowProps) {
  const { width, height, cells } = layout;
  const svgRef = useRef<SVGSVGElement>(null);
  const drag = useRef<{ id: number; cell: number; x: number; y: number } | null>(null);

  const onPath = new Set(path);
  const vw = width * S + PAD * 2;
  const vh = height * S + PAD * 2;
  const centre = (cell: number) => ({
    x: PAD + (cell % width) * S + S / 2,
    y: PAD + Math.floor(cell / width) * S + S / 2,
  });

  // Client point -> viewBox point, through the SVG's own transform so
  // letterboxing and CSS scaling are accounted for.
  const toLocal = (clientX: number, clientY: number) => {
    const svg = svgRef.current;
    const m = svg?.getScreenCTM();
    if (!svg || !m) return null;
    const pt = new DOMPoint(clientX, clientY).matrixTransform(m.inverse());
    return { x: pt.x, y: pt.y };
  };
  const cellAt = (x: number, y: number) => {
    const c = Math.floor((x - PAD) / S);
    const r = Math.floor((y - PAD) / S);
    if (c < 0 || r < 0 || c >= width || r >= height) return -1;
    return r * width + c;
  };

  const down = (e: ReactPointerEvent<SVGSVGElement>) => {
    if (disabled || (e.pointerType === "mouse" && e.button !== 0)) return;
    const p = toLocal(e.clientX, e.clientY);
    if (!p) return;
    const cell = cellAt(p.x, p.y);
    if (cell < 0) return;
    e.preventDefault();
    e.currentTarget.setPointerCapture(e.pointerId);
    drag.current = { id: e.pointerId, cell, x: p.x, y: p.y };
    onCellDown?.(cell);
  };

  const move = (e: ReactPointerEvent<SVGSVGElement>) => {
    const d = drag.current;
    if (!d || d.id !== e.pointerId) return;
    const p = toLocal(e.clientX, e.clientY);
    if (!p) return;
    // Sample along the segment so a quick flick still visits every cell.
    const steps = Math.max(1, Math.ceil(Math.hypot(p.x - d.x, p.y - d.y) / (S / 4)));
    for (let i = 1; i <= steps; i++) {
      const cell = cellAt(d.x + ((p.x - d.x) * i) / steps, d.y + ((p.y - d.y) * i) / steps);
      if (cell >= 0 && cell !== d.cell) {
        d.cell = cell;
        onCellEnter?.(cell);
      }
    }
    d.x = p.x;
    d.y = p.y;
  };

  const up = (e: ReactPointerEvent<SVGSVGElement>) => {
    const d = drag.current;
    if (!d || d.id !== e.pointerId) return;
    drag.current = null;
    onRelease?.();
  };

  const points = path.map(centre);
  const head = !closed && path.length > 1 ? centre(path[path.length - 1]) : null;

  return (
    <svg
      ref={svgRef}
      viewBox={`0 0 ${vw} ${vh}`}
      preserveAspectRatio="xMidYMid meet"
      role="img"
      aria-label={label}
      onPointerDown={down}
      onPointerMove={move}
      onPointerUp={up}
      onPointerCancel={up}
      onLostPointerCapture={up}
      style={{
        width: "100%",
        height: "100%",
        display: "block",
        touchAction: "none",
        userSelect: "none",
        cursor: disabled ? "default" : "pointer",
      }}
    >
      <style>{`
        @media (prefers-reduced-motion: no-preference) {
          .scout-won { animation: scout-pulse 900ms var(--ease) 2; }
          @keyframes scout-pulse { 0%, 100% { stroke-width: 14px; } 45% { stroke-width: 24px; } }
        }
      `}</style>

      {/* Ground: a tile per cell, rocks where nothing can pass */}
      {[...cells].map((_, cell) => (
        <Tile key={cell} x={PAD + (cell % width) * S} y={PAD + Math.floor(cell / width) * S} fill={TILE} />
      ))}
      {[...cells].map((ch, cell) => (ch === "#" ? <Stone key={cell} {...centre(cell)} variant={cell} /> : null))}

      {/* The trail through cell centres */}
      <Trail points={points} closed={closed} className={celebrate ? "scout-won" : undefined} />
      {head && <circle cx={head.x} cy={head.y} r={13} fill={HONEY} stroke={INK} strokeWidth={6} />}

      {/* Flowers and the hive sit on top */}
      {[...cells].map((ch, cell) => {
        const { x, y } = centre(cell);
        if (ch === "H") return <Hive key={cell} x={x} y={y} home={path.length > 0} />;
        if (isFlowerCode(ch)) {
          const petals = Number(ch);
          const touches = touchesOf(layout, onPath, cell);
          const left = petals - touches;
          const state = left < 0 ? "over" : left === 0 ? "done" : "open";
          return (
            <Flower
              key={cell}
              x={x}
              y={y}
              petals={petals}
              filled={Math.min(touches, petals)}
              state={state}
              label={state === "done" ? undefined : left < 0 ? `−${-left}` : petals === 0 ? undefined : String(left)}
            />
          );
        }
        return null;
      })}
    </svg>
  );
}
