"use client";

import { useEffect, useState, type ReactNode } from "react";
import { ArrowLeft, ArrowRight, RotateCcw } from "lucide-react";
import { INK } from "./art/palette";

/**
 * The how-to-play demo player. A game scripts a tiny example puzzle as a list
 * of frames, each held for `ms` and belonging to one captioned beat; the
 * player plays one beat's frames, lingers on its last frame long enough to
 * read the caption, then moves on by itself, looping at the end. Back and Next
 * step through by hand (restarting the clock), and the beats double as the
 * demo's chapter dots, so a reader can jump to any step, or replay one.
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
  // Bumped on a jump or replay to remount the board, so it starts the beat
  // fresh rather than transitioning backwards (and replays a one-frame beat).
  const [run, setRun] = useState(0);
  const frame = frames[index];
  /** The beat has played out and is lingering on its last frame. */
  const done = frames[index + 1]?.beat !== frame.beat;
  const last = frame.beat === beats.length - 1;

  const jump = (beat: number) => {
    setIndex(Math.max(0, frames.findIndex((f) => f.beat === beat)));
    setRun((r) => r + 1);
  };
  // Carry straight on from a finished step; anything else restarts the board.
  const next = () => (done && !last ? setIndex(index + 1) : jump(last ? 0 : frame.beat + 1));
  const back = () => jump(frame.beat === 0 ? beats.length - 1 : frame.beat - 1);

  // Every frame change (or manual jump) restarts the clock, so a tap on Back
  // or Next always gets the step's full time before the demo moves on.
  useEffect(() => {
    const hold = frames[index].ms * SLOW + (done ? BEAT_PAUSE : 0);
    const id = window.setTimeout(() => {
      if (done && last) {
        setIndex(0);
        setRun((r) => r + 1);
      } else setIndex((i) => i + 1);
    }, hold);
    return () => window.clearTimeout(id);
  }, [index, run, frames, done, last]);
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
        <div key={run} className="relative h-full w-full">{render(frame, index)}</div>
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

      <div className="flex items-center justify-between" style={{ marginTop: 8 }}>
        <button
          type="button"
          onClick={() => jump(frame.beat)}
          aria-label="Replay this step"
          className="p-1 text-ink-2 transition-colors hover:text-true"
        >
          <RotateCcw size={16} strokeWidth={1.8} />
        </button>

        <div className="flex justify-center" style={{ gap: 6 }}>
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

        <div className="flex items-center" style={{ gap: 4 }}>
          <button
            type="button"
            onClick={back}
            aria-label="Previous step"
            className="p-1 text-ink-2 transition-colors hover:text-true"
          >
            <ArrowLeft size={15} strokeWidth={2} />
          </button>
          <button
            type="button"
            onClick={next}
            className="flex items-center gap-1 text-ink-2 transition-colors hover:text-true"
            style={{ fontFamily: "var(--font-ui)", fontWeight: 600, fontSize: 13, padding: "4px 2px" }}
          >
            {last ? "Again" : "Next"}
            <ArrowRight size={15} strokeWidth={2} />
          </button>
        </div>
      </div>
    </div>
  );
}

/** Stretches every frame's hold, so each step's animation is easy to follow. */
const SLOW = 1.35;

/** Extra time on a step's last frame, to read the caption before moving on. */
const BEAT_PAUSE = 2200;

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
