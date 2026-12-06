import type { ReactNode } from "react";
import type { GameConfig } from "../types";

/**
 * The frame every board sits in, so the three games share one layout: a
 * headline and the game's running numbers across the top of the canvas, the
 * drawing filling the middle, one line of guidance under it, and the controls
 * beneath the canvas.
 *
 * `children` is the drawing. It's laid into a box that fills the space left
 * over, so an SVG with `preserveAspectRatio="xMidYMid meet"` and full width and
 * height centres itself at the largest size that fits.
 */
export default function BoardFrame({
  config,
  headline,
  sub,
  stats,
  hint,
  controls,
  children,
}: {
  config: GameConfig;
  headline: ReactNode;
  /** A smaller line under the headline. */
  sub?: ReactNode;
  /** The running numbers, as label/value pairs: "Moves 3". */
  stats: Array<[label: string, value: ReactNode]>;
  hint: ReactNode;
  controls: ReactNode;
  children: ReactNode;
}) {
  return (
    <>
      <div
        className="canvas-box flex flex-col"
        style={{ ["--canvas-h" as string]: `${config.canvas.h}px`, padding: 12 }}
      >
        <div className="flex items-end justify-between gap-3 pb-2">
          <div aria-live="polite" className="min-w-0">
            <div
              className="truncate"
              style={{
                fontFamily: "var(--font-display)",
                fontWeight: 700,
                fontSize: 20,
                lineHeight: 1.1,
                color: "var(--color-true)",
              }}
            >
              {headline}
            </div>
            {sub && (
              <div style={{ marginTop: 2, fontFamily: "var(--font-ui)", fontSize: 12, color: "var(--color-ink-2)" }}>
                {sub}
              </div>
            )}
          </div>
          <div
            className="shrink-0 text-right"
            style={{
              fontFamily: "var(--font-ui)",
              fontWeight: 600,
              fontSize: 11,
              letterSpacing: "0.08em",
              textTransform: "uppercase",
              color: "var(--color-ink-2)",
              fontVariantNumeric: "tabular-nums",
            }}
          >
            {stats.map(([label, value], i) => (
              <span key={label}>
                {i > 0 && <span style={{ color: "var(--color-accent)", padding: "0 5px" }}>•</span>}
                {label} <span style={{ color: "var(--color-true)" }}>{value}</span>
              </span>
            ))}
          </div>
        </div>

        <div className="relative min-h-0 flex-1">
          <div className="absolute inset-0">{children}</div>
        </div>

        <div
          role="status"
          aria-live="polite"
          className="pt-2 text-center"
          style={{ fontFamily: "var(--font-ui)", fontSize: 13, color: "var(--color-ink-2)", minHeight: 26 }}
        >
          {hint}
        </div>
      </div>

      <div className="flex gap-2.5 px-4 lg:mt-7 lg:justify-center lg:gap-3 lg:px-0">{controls}</div>
    </>
  );
}
