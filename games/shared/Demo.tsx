"use client";

import { useEffect, useState, type ReactNode } from "react";
import { INK } from "./art/palette";

/**
 * The how-to-play demo player. A game scripts a tiny example puzzle as a list
 * of frames, each held for `ms` and belonging to one captioned beat; the
 * player steps through them on a loop and draws whatever `render` returns for
 * the current frame. The beats double as the demo's chapter dots, so a reader
 * can jump straight to the part they missed.
 *
 * Frames are whole board states rather than tweens, so the boards' own CSS
 * transitions do the in-betweening and reduced motion degrades to a slideshow.
 */

export interface DemoBeat {
  title: string;
  text: string;
}

export interface DemoFrame {
  /** Index into `beats`. */
  beat: number;
  /** How long the frame holds. */
  ms: number;
}

export default function DemoPlayer<F extends DemoFrame>({
  beats,
  frames,
  render,
  label,
}: {
  beats: DemoBeat[];
  frames: F[];
  render(frame: F, index: number): ReactNode;
  /** Accessible description of the animation as a whole. */
  label: string;
}) {
  const [index, setIndex] = useState(0);
  const frame = frames[index];

  useEffect(() => {
    const id = window.setTimeout(() => setIndex((i) => (i + 1) % frames.length), frames[index].ms);
    return () => window.clearTimeout(id);
  }, [index, frames]);

  const jump = (beat: number) => setIndex(Math.max(0, frames.findIndex((f) => f.beat === beat)));
  const { title, text } = beats[frame.beat];

  return (
    <div>
      <div
        role="img"
        aria-label={label}
        className="relative bg-paper"
        style={{ height: 228, padding: 14, border: "1px solid var(--hair)" }}
      >
        <style>{CSS}</style>
        <div className="relative h-full w-full">{render(frame, index)}</div>
      </div>

      <div className="flex items-start gap-3" style={{ marginTop: 14, minHeight: 62 }}>
        <span
          aria-hidden
          className="shrink-0 bg-accent text-true"
          style={{
            width: 26,
            height: 26,
            display: "grid",
            placeItems: "center",
            fontFamily: "var(--font-ui)",
            fontWeight: 700,
            fontSize: 13,
          }}
        >
          {frame.beat + 1}
        </span>
        <div aria-live="polite" className="min-w-0">
          <div style={{ fontFamily: "var(--font-display)", fontWeight: 700, fontSize: 17, lineHeight: 1.2 }}>
            {title}
          </div>
          <p className="deck" style={{ marginTop: 3, fontSize: 13.5 }}>
            {text}
          </p>
        </div>
      </div>

      <div className="flex justify-center" style={{ gap: 6, marginTop: 8 }}>
        {beats.map((b, i) => (
          <button
            key={b.title}
            type="button"
            onClick={() => jump(i)}
            aria-label={`Step ${i + 1}: ${b.title}`}
            aria-current={i === frame.beat ? "step" : undefined}
            className="demo-dot"
            style={{
              width: i === frame.beat ? 22 : 8,
              height: 8,
              borderRadius: 4,
              background: i === frame.beat ? "var(--color-ink)" : "var(--hair-14)",
            }}
          />
        ))}
      </div>
    </div>
  );
}

/**
 * Where the demo's reader is touching, in board units. It glides between
 * positions; `press` shows a finger down (dragging), and a change of `tap`
 * sends out one ripple, for a tap.
 */
export function Pointer({
  x,
  y,
  press = false,
  tap,
  hidden = false,
}: {
  x: number;
  y: number;
  press?: boolean;
  /** Change this to ripple once. */
  tap?: string | number;
  hidden?: boolean;
}) {
  return (
    <g
      className="demo-pointer"
      pointerEvents="none"
      style={{ transform: `translate(${x}px, ${y}px)`, opacity: hidden ? 0 : 1 }}
    >
      {tap !== undefined && (
        <circle key={tap} className="demo-ripple" r={24} fill="none" stroke={INK} strokeWidth={5} />
      )}
      <circle
        r={press ? 17 : 21}
        fill="rgba(30, 30, 30, 0.32)"
        stroke="#ffffff"
        strokeWidth={4}
        className="demo-finger"
      />
    </g>
  );
}

/** An SVG layer over a board drawing, sharing its viewBox, for the pointer. */
export function Overlay({ viewBox, children }: { viewBox: string; children: ReactNode }) {
  return (
    <svg
      viewBox={viewBox}
      preserveAspectRatio="xMidYMid meet"
      className="pointer-events-none absolute inset-0 h-full w-full"
      style={{ overflow: "visible" }}
    >
      {children}
    </svg>
  );
}

const CSS = `
.demo-dot { transition: width 220ms var(--ease), background-color 220ms var(--ease); }
.demo-pointer { transition: transform 360ms var(--ease), opacity 200ms; }
.demo-finger { transition: r 140ms var(--ease); }
.demo-ripple { animation: demo-ripple 620ms ease-out both; transform-box: fill-box; transform-origin: center; }
@keyframes demo-ripple {
  from { opacity: 0.7; transform: scale(0.6); }
  to { opacity: 0; transform: scale(2.1); }
}
@media (prefers-reduced-motion: reduce) {
  .demo-dot, .demo-pointer, .demo-finger { transition: none; }
  .demo-ripple { animation: none; opacity: 0; }
}
`;
