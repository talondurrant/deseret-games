"use client";

import { useRef, type PointerEvent as ReactPointerEvent } from "react";
import { isFlowerCode, touchesOf, type ScoutLayout } from "./engine";

/**
 * The meadow drawing, shared by the reader's board and the admin editor: the
 * grid, the hive, flowers with their petals, obstacles, and the trail. It
 * turns pointer input into cell events and leaves the trail logic to its
 * parent, which is what differs between playing and authoring.
 */

const S = 100; // one cell, in viewBox units
const PAD = 8;

const INK = "var(--color-ink)";
const ACCENT = "var(--color-accent)";
const OVER = "#c62828";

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
  if (closed && points.length > 0) points.push(points[0]);
  const polyline = points.map((p) => `${p.x},${p.y}`).join(" ");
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

      {/* Ground and grid */}
      <rect x={PAD} y={PAD} width={width * S} height={height * S} fill="var(--color-paper)" />
      <g stroke="var(--hair)" strokeWidth={2}>
        {Array.from({ length: width + 1 }, (_, c) => (
          <line key={`v${c}`} x1={PAD + c * S} y1={PAD} x2={PAD + c * S} y2={PAD + height * S} />
        ))}
        {Array.from({ length: height + 1 }, (_, r) => (
          <line key={`h${r}`} x1={PAD} y1={PAD + r * S} x2={PAD + width * S} y2={PAD + r * S} />
        ))}
      </g>

      {/* Meadow dots and obstacles */}
      {[...cells].map((ch, cell) => {
        const { x, y } = centre(cell);
        if (ch === ".") return onPath.has(cell) ? null : <circle key={cell} cx={x} cy={y} r={4} fill="var(--hair-28)" />;
        if (ch === "#") return <Stone key={cell} x={x} y={y} variant={cell} />;
        return null;
      })}

      {/* The trail: ink edge, yellow core, through cell centres */}
      {points.length > 1 && (
        <g fill="none" strokeLinecap="round" strokeLinejoin="round">
          <polyline points={polyline} stroke={INK} strokeWidth={28} />
          <polyline
            points={polyline}
            stroke={ACCENT}
            strokeWidth={14}
            className={celebrate ? "scout-won" : undefined}
          />
        </g>
      )}
      {head && (
        <circle cx={head.x} cy={head.y} r={13} fill={ACCENT} stroke={INK} strokeWidth={6} />
      )}

      {/* Flowers and the hive sit on top */}
      {[...cells].map((ch, cell) => {
        const { x, y } = centre(cell);
        if (ch === "H") return <Hive key={cell} x={x} y={y} active={path.length > 0} />;
        if (isFlowerCode(ch)) {
          return (
            <Flower key={cell} x={x} y={y} petals={Number(ch)} touches={touchesOf(layout, onPath, cell)} />
          );
        }
        return null;
      })}
    </svg>
  );
}

function Hive({ x, y, active }: { x: number; y: number; active: boolean }) {
  const hex = (r: number) =>
    Array.from({ length: 6 }, (_, i) => {
      const a = (Math.PI / 3) * i + Math.PI / 6;
      return `${(x + r * Math.cos(a)).toFixed(1)},${(y + r * Math.sin(a)).toFixed(1)}`;
    }).join(" ");
  return (
    <g>
      <polygon points={hex(34)} fill={ACCENT} stroke={INK} strokeWidth={6} strokeLinejoin="round" />
      <polygon points={hex(17)} fill={active ? INK : "none"} stroke={INK} strokeWidth={5} strokeLinejoin="round" />
    </g>
  );
}

function Flower({ x, y, petals, touches }: { x: number; y: number; petals: number; touches: number }) {
  const over = touches > petals;
  const done = touches === petals;
  const left = petals - touches;

  if (petals === 0) {
    // A closed bud on a short stem: wants no trail beside it at all.
    const stroke = over ? OVER : INK;
    return (
      <g>
        <path d={`M${x} ${y + 30} L${x} ${y + 8}`} stroke={stroke} strokeWidth={5} strokeLinecap="round" />
        <path
          d={`M${x} ${y - 26} C${x + 18} ${y - 10} ${x + 14} ${y + 10} ${x} ${y + 10} C${x - 14} ${y + 10} ${x - 18} ${y - 10} ${x} ${y - 26} Z`}
          fill={over ? "#fdecea" : "var(--color-paper)"}
          stroke={stroke}
          strokeWidth={5}
          strokeLinejoin="round"
        />
        {over && <Count x={x} y={y - 6} text={`−${touches}`} fill={OVER} size={18} />}
      </g>
    );
  }

  const filled = Math.min(touches, petals);
  return (
    <g>
      {Array.from({ length: petals }, (_, i) => {
        const angle = -90 + (360 / petals) * i;
        return (
          <ellipse
            key={i}
            cx={x}
            cy={y - 23}
            rx={13}
            ry={20}
            transform={`rotate(${angle + 90} ${x} ${y})`}
            fill={i < filled ? ACCENT : "var(--color-paper)"}
            stroke={over ? OVER : INK}
            strokeWidth={5}
          />
        );
      })}
      <circle
        cx={x}
        cy={y}
        r={15}
        fill={over ? OVER : done ? INK : "var(--color-paper)"}
        stroke={over ? OVER : INK}
        strokeWidth={5}
      />
      {!done && <Count x={x} y={y} text={over ? `−${-left}` : String(left)} fill={over ? "#fff" : INK} size={19} />}
    </g>
  );
}

function Count({ x, y, text, fill, size }: { x: number; y: number; text: string; fill: string; size: number }) {
  return (
    <text
      x={x}
      y={y}
      textAnchor="middle"
      dominantBaseline="central"
      fill={fill}
      style={{ fontFamily: "var(--font-ui)", fontWeight: 700, fontSize: size, pointerEvents: "none" }}
    >
      {text}
    </text>
  );
}

function Stone({ x, y, variant }: { x: number; y: number; variant: number }) {
  // A couple of pebble shapes, chosen by cell so the meadow isn't uniform.
  const tilt = ((variant * 37) % 50) - 25;
  return (
    <g transform={`rotate(${tilt} ${x} ${y})`}>
      <ellipse cx={x - 4} cy={y + 4} rx={32} ry={24} fill="#d6d6d6" stroke="#b3b3b3" strokeWidth={4} />
      {variant % 2 === 0 && (
        <ellipse cx={x + 16} cy={y - 14} rx={15} ry={12} fill="#e2e2e2" stroke="#b3b3b3" strokeWidth={4} />
      )}
    </g>
  );
}
