import type { CSSProperties } from "react";
import type { DayStatus } from "@/lib/games/seed";

/**
 * One day in a calendar or week strip. Four states, and they are the same four
 * everywhere they appear — the archive calendar, the desktop week strip, and
 * the hub's "Your week" all read from this table.
 */
export function dayCellStyle(status: DayStatus): CSSProperties {
  switch (status) {
    case "solved":
      return {
        background: "var(--color-ink)",
        color: "var(--color-paper)",
        fontWeight: 600,
        fontSize: 12,
      };
    case "today":
      return {
        background: "var(--color-accent)",
        color: "var(--color-true)",
        fontWeight: 700,
        fontSize: 13,
      };
    case "missed":
      return {
        background: "var(--color-tint)",
        border: "1px solid var(--hair)",
        color: "var(--color-mute)",
        fontWeight: 400,
        fontSize: 12,
      };
    case "future":
    case "none":
    default:
      return {
        border: "1px solid rgba(0,0,0,.08)",
        color: "var(--color-disable)",
        fontWeight: 400,
        fontSize: 12,
      };
  }
}

export const DAY_LEGEND: Array<{ status: DayStatus; label: string }> = [
  { status: "solved", label: "Solved" },
  { status: "missed", label: "Missed" },
  { status: "today", label: "Today" },
];

export function Legend() {
  return (
    <div className="flex items-center gap-5">
      {DAY_LEGEND.map(({ status, label }) => (
        <span key={label} className="flex items-center gap-2">
          <span
            aria-hidden
            style={{ width: 10, height: 10, ...swatchOnly(dayCellStyle(status)) }}
          />
          <span
            style={{
              fontFamily: "var(--font-ui)",
              fontWeight: 400,
              fontSize: 11.5,
              color: "var(--color-ink-2)",
            }}
          >
            {label}
          </span>
        </span>
      ))}
    </div>
  );
}

/** Strip the type properties off a cell style, leaving just the swatch. */
function swatchOnly(style: CSSProperties): CSSProperties {
  const { background, border } = style;
  return { background, border, display: "inline-block" };
}
