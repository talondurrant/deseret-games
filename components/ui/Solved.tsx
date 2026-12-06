import { Check } from "lucide-react";
import { formatShortClock } from "@/lib/games/format";

/**
 * The marks for a finished puzzle. One look everywhere a game is listed —
 * a yellow square with a black check — so "done" reads at a glance instead of
 * hiding in a meta line.
 */
export function SolvedBadge({ size = 22 }: { size?: number }) {
  return (
    <span
      className="inline-flex shrink-0 items-center justify-center bg-accent"
      style={{ width: size, height: size, color: "var(--color-true)" }}
      role="img"
      aria-label="Solved"
    >
      <Check size={Math.round(size * 0.68)} strokeWidth={3} aria-hidden />
    </span>
  );
}

/** Laid over a game's cover art once today's puzzle is solved. */
export function SolvedStamp({ ms }: { ms: number | null }) {
  return (
    <span
      className="absolute left-3 top-3 inline-flex items-center gap-2 bg-ink"
      style={{
        padding: "5px 10px 5px 5px",
        fontFamily: "var(--font-ui)",
        fontWeight: 600,
        fontSize: 11,
        letterSpacing: "0.12em",
        textTransform: "uppercase",
        color: "var(--color-paper)",
      }}
    >
      <SolvedBadge size={18} />
      Solved{ms !== null && ` · ${formatShortClock(ms)}`}
    </span>
  );
}

/**
 * One segment per game, filled as each is solved — the hub's "how much of
 * today is left" at a glance.
 */
export function TodayProgress({
  states,
  className,
}: {
  states: Array<"new" | "in_progress" | "solved">;
  className?: string;
}) {
  const solved = states.filter((s) => s === "solved").length;
  const done = solved === states.length;
  return (
    <div className={`flex items-center gap-3 ${className ?? ""}`}>
      <div className="flex flex-1 gap-1" aria-hidden>
        {states.map((state, i) => (
          <span
            key={i}
            className="flex-1"
            style={{
              height: 6,
              background:
                state === "solved"
                  ? done
                    ? "var(--color-accent)"
                    : "var(--color-ink)"
                  : state === "in_progress"
                    ? "var(--hair-28)"
                    : "var(--color-tint)",
            }}
          />
        ))}
      </div>
      <span
        className="shrink-0"
        style={{
          fontFamily: "var(--font-ui)",
          fontWeight: 600,
          fontSize: 11,
          letterSpacing: "0.08em",
          textTransform: "uppercase",
          color: done ? "var(--color-true)" : "var(--color-ink-2)",
        }}
      >
        {done ? "All solved" : `${solved} of ${states.length} solved`}
      </span>
    </div>
  );
}
